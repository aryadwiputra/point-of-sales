<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Api\V1\Pos\Concerns\HandlesPosCheckout;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\SyncTransactionsRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Cart;
use App\Models\CustomerVoucher;
use App\Models\Product;
use App\Models\Transaction;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\Payments\PaymentGatewayManager;
use App\Services\UnitConversionService;
use App\Support\Checkout\CheckoutFingerprint;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SyncController extends Controller
{
    use ApiResponder;
    use HandlesPosCheckout;

    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly UnitConversionService $unitConversionService,
        private readonly CheckoutService $checkoutService,
    ) {}

    public function syncTransactions(SyncTransactionsRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $results = [];

        foreach ($validated['transactions'] as $index => $payload) {
            $uuid = $payload['client_uuid'];
            $fingerprint = CheckoutFingerprint::fromSyncPayload($payload);

            if ($existing = Transaction::where('client_uuid', $uuid)->first()) {
                $existingFingerprint = $existing->sync_fingerprint;

                $results[] = array_merge([
                    'client_uuid' => $uuid,
                    'status' => ($existingFingerprint && $existingFingerprint !== $fingerprint)
                        ? 'conflict'
                        : 'duplicate',
                    'transaction_id' => $existing->id,
                    'invoice' => $existing->invoice,
                ], $existingFingerprint && $existingFingerprint !== $fingerprint ? [
                    'reason' => 'UUID sudah dipakai dengan payload berbeda.',
                ] : []);

                continue;
            }

            $response = $this->syncOne($request, $payload, $uuid, $fingerprint);

            $results[] = array_merge(['client_uuid' => $uuid], $response);
        }

        return $this->ok(['results' => $results]);
    }

    private function syncOne(Request $request, array $payload, string $uuid, string $fingerprint): array
    {
        $isPayLater = (bool) ($payload['pay_later'] ?? false);
        $user = $request->user();

        if (! $user) {
            return ['status' => 'failed', 'reason' => 'Tidak terautentikasi.'];
        }

        try {
            $shift = $this->cashierShiftService->getActiveShiftForUser($user->id);

            if (! $shift) {
                return ['status' => 'failed', 'reason' => 'Shift kasir belum dibuka. Transaksi offline tetap tersimpan di antrean.'];
            }

            $createdCartIds = [];

            if (! empty($payload['customer_voucher_id'])) {
                $voucher = CustomerVoucher::find($payload['customer_voucher_id']);

                $voucherValid = $voucher
                    && (! $payload['customer_id'] || (int) $voucher->customer_id === (int) $payload['customer_id'])
                    && $voucher->is_active
                    && ! $voucher->is_used
                    && (! $voucher->starts_at || $voucher->starts_at->lte(now()))
                    && (! $voucher->expires_at || $voucher->expires_at->gte(now()));

                if (! $voucherValid) {
                    return ['status' => 'failed', 'reason' => 'Voucher tidak valid untuk transaksi ini.'];
                }
            }

            foreach ($payload['items'] as $item) {
                $product = Product::find($item['product_id']);

                if (! $product) {
                    $this->deleteCarts($createdCartIds);

                    return ['status' => 'failed', 'reason' => "Produk #{$item['product_id']} tidak ditemukan."];
                }

                if ($product->is_composite) {
                    $product->load('components');
                    $sellPrice = (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty);
                    $cart = Cart::create([
                        'cashier_id' => $user->id,
                        'warehouse_id' => $shift->warehouse_id,
                        'product_id' => $product->id,
                        'unit_id' => null,
                        'conversion_factor' => 1,
                        'qty' => $item['qty'],
                        'price' => $sellPrice * $item['qty'],
                    ]);
                } else {
                    $unitId = isset($item['unit_id']) ? (int) $item['unit_id'] : $product->baseUnit()?->id;
                    $pu = $product->units()->where('unit_id', $unitId)->first();
                    $conversionFactor = $pu?->pivot->conversion_factor ?? 1;
                    $sellPrice = $this->unitConversionService->getSellPrice($product, $unitId);

                    $cart = Cart::create([
                        'cashier_id' => $user->id,
                        'warehouse_id' => $shift->warehouse_id,
                        'product_id' => $product->id,
                        'unit_id' => $unitId,
                        'conversion_factor' => $conversionFactor,
                        'qty' => $item['qty'],
                        'price' => $sellPrice * $item['qty'],
                    ]);
                }

                $createdCartIds[] = $cart->id;
            }

            $isBankTransfer = ! $isPayLater
                && ($payload['payment_method'] ?? 'cash') === 'bank_transfer';

            // Split payment offline: tenders dari antrean offline diteruskan apa
            // adanya ke checkout online; `CheckoutService` menormalisasi dan
            // menandai transaksi `split` bila tenders > 1.
            $tenders = ! $isPayLater && ! empty($payload['tenders'])
                ? array_values(array_map(fn (array $tender) => array_filter([
                    'method' => $tender['method'],
                    'amount' => (int) ($tender['amount'] ?? 0),
                    'cash_received' => isset($tender['cash_received']) ? (int) $tender['cash_received'] : null,
                    'bank_account_id' => isset($tender['bank_account_id']) ? (int) $tender['bank_account_id'] : null,
                ], fn ($value) => $value !== null), $payload['tenders']))
                : [];

            $checkoutRequest = new Request(array_filter([
                'customer_id' => $payload['customer_id'] ?? null,
                'customer_voucher_id' => $payload['customer_voucher_id'] ?? null,
                'discount' => $payload['discount'] ?? 0,
                'shipping_cost' => $payload['shipping_cost'] ?? 0,
                'courier' => $payload['courier'] ?? null,
                'redeem_points' => $payload['redeem_points'] ?? 0,
                'cash' => $payload['cash'] ?? null,
                'payment_method' => $isPayLater
                    ? 'pay_later'
                    : ($tenders !== []
                        ? ($payload['payment_method'] ?? 'cash')
                        : ($isBankTransfer ? 'bank_transfer' : 'cash')),
                'tenders' => $tenders !== [] ? $tenders : null,
                'bank_account_id' => $payload['bank_account_id'] ?? null,
                'due_date' => $isPayLater ? ($payload['due_date'] ?? null) : null,
                'order_type' => $payload['order_type'] ?? null,
                'note' => $payload['note'] ?? null,
                'client_uuid' => $uuid,
                'sync_fingerprint' => $fingerprint,
                'only_cart_ids' => $createdCartIds,
            ], fn ($value) => $value !== null));

            $checkoutRequest->setUserResolver(fn () => $user);

            try {
                $response = $this->checkout($checkoutRequest, app(PaymentGatewayManager::class));
            } catch (UniqueConstraintViolationException $e) {
                $existing = Transaction::where('client_uuid', $uuid)->first();

                if (! $existing) {
                    report($e);

                    return ['status' => 'failed', 'reason' => 'Gagal sinkronisasi: transaksi tidak dapat diselesaikan.'];
                }

                return [
                    'status' => ($existing->sync_fingerprint && $existing->sync_fingerprint !== $fingerprint)
                        ? 'conflict'
                        : 'duplicate',
                    'transaction_id' => $existing->id,
                    'invoice' => $existing->invoice,
                ] + (($existing->sync_fingerprint && $existing->sync_fingerprint !== $fingerprint) ? [
                    'reason' => 'UUID sudah dipakai dengan payload berbeda.',
                ] : []);
            }

            $json = json_decode($response->getContent(), true);

            if ($response->isSuccessful()) {
                $transactionId = data_get($json, 'data.id');

                return [
                    'status' => $response->getStatusCode() === 202 ? 'pending_approval' : 'synced',
                    'transaction_id' => $transactionId,
                    'invoice' => data_get($json, 'data.invoice'),
                    'grand_total' => (int) data_get($json, 'data.grand_total', 0),
                ];
            }

            $this->deleteCarts($createdCartIds);

            return ['status' => 'failed', 'reason' => data_get($json, 'message', 'Checkout gagal.')];
        } catch (\Throwable $e) {
            report($e);

            return ['status' => 'failed', 'reason' => $e->getMessage()];
        }
    }

    private function deleteCarts(array $ids): void
    {
        if ($ids !== []) {
            Cart::whereIn('id', $ids)->delete();
        }
    }
}
