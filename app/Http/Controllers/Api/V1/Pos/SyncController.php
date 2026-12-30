<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Api\V1\Pos\Concerns\HandlesPosCheckout;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\SyncTransactionsRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Cart;
use App\Models\CustomerVoucher;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Transaction;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\Payments\PaymentGatewayManager;
use App\Services\StockMutationService;
use App\Services\TaxService;
use App\Services\UnitConversionService;
use App\Support\Checkout\CheckoutFingerprint;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class SyncController extends Controller
{
    use ApiResponder;
    use HandlesPosCheckout;

    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly UnitConversionService $unitConversionService,
        private readonly CheckoutService $checkoutService,
        private readonly TaxService $taxService,
        private readonly StockMutationService $stockMutationService,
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

    /**
     * Resolve an offline sync conflict for one queued transaction.
     *
     * `keep_server` — the server copy wins; the queued record is retired.
     * `override`   — the queued payload replaces the server transaction:
     *                quantities, prices, stock, profit, totals, tax and
     *                fingerprint are recomputed from the new items.
     */
    public function resolveTransaction(Request $request, string $uuid): JsonResponse
    {
        $validated = Validator::make($request->all(), [
            'action' => ['required', 'in:keep_server,override'],
            // Override carries the full replacement payload — the same shape
            // the sync flush sends — so the recomputed fingerprint matches
            // what the next flush of the updated queued record produces.
            'items' => ['required_if:action,override', 'array', 'min:1'],
            'items.*.product_id' => ['required_if:action,override', 'integer', 'exists:products,id'],
            'items.*.qty' => ['required_if:action,override', 'numeric', 'min:0.01'],
            'items.*.unit_id' => ['nullable', 'integer', 'exists:units,id'],
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_voucher_id' => ['nullable', 'integer', 'exists:customer_vouchers,id'],
            'discount' => ['nullable', 'integer', 'min:0'],
            'shipping_cost' => ['nullable', 'integer', 'min:0'],
            'redeem_points' => ['nullable', 'integer', 'min:0'],
            'pay_later' => ['nullable', 'boolean'],
            'payment_method' => ['nullable', 'in:cash,pay_later,bank_transfer,split'],
            'bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'due_date' => ['nullable', 'date'],
            'order_type' => ['nullable', 'in:in_store,takeaway,delivery'],
            'note' => ['nullable', 'string', 'max:1000'],
            'cash' => ['nullable', 'numeric', 'min:0'],
            'tenders' => ['nullable', 'array', 'max:2'],
            'tenders.*.method' => ['required', 'string'],
            'tenders.*.amount' => ['required', 'integer', 'min:1'],
            'tenders.*.cash_received' => ['nullable', 'integer', 'min:0'],
            'tenders.*.bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
        ])->validate();

        $transaction = Transaction::where('client_uuid', $uuid)->first();

        if (! $transaction) {
            return $this->notFound('Transaksi tidak ditemukan.');
        }

        if ($validated['action'] === 'keep_server') {
            return $this->ok([
                'client_uuid' => $uuid,
                'status' => 'duplicate',
                'transaction_id' => $transaction->id,
                'invoice' => $transaction->invoice,
            ]);
        }

        try {
            $updated = $this->applyOverride($transaction, $validated, $request->user()->id);
        } catch (ValidationException $e) {
            return $this->validationError($e->errors(), $e->getMessage());
        }

        return $this->ok([
            'client_uuid' => $uuid,
            'status' => 'synced',
            'transaction_id' => $transaction->id,
            'invoice' => $transaction->invoice,
            'grand_total' => $updated,
        ]);
    }

    /**
     * Replace the line quantities of a transaction and recompute everything
     * derived from them (line prices, warehouse + aggregate stock with stock
     * mutations, profit, tax, grand total, fingerprint). Returns the new
     * grand total.
     */
    private function applyOverride(Transaction $transaction, array $payload, int $userId): int
    {
        return DB::transaction(function () use ($transaction, $payload, $userId) {
            $warehouseId = $transaction->warehouse_id;

            $newQtyByProduct = [];
            foreach ($payload['items'] as $item) {
                $newQtyByProduct[(int) $item['product_id']] = round((float) $item['qty'], 3);
            }

            $transaction->load('details.product', 'details.modifiers');

            $subtotal = 0;
            $profitLines = [];

            foreach ($transaction->details as $detail) {
                $productId = (int) $detail->product_id;
                $qty = $newQtyByProduct[$productId] ?? null;

                if ($qty === null) {
                    continue; // product no longer in the payload — leave untouched
                }

                $oldBaseQty = $detail->baseQuantity();
                $baseQty = (int) round($qty * (float) $detail->conversion_factor);
                $detailQtyChanged = $baseQty !== $oldBaseQty;

                $detail->update(['qty' => $qty]);

                if ($detail->product->is_composite) {
                    $detail->product->load('components');
                    $lineTotal = (int) $detail->product->components->sum(
                        fn ($c) => $c->sell_price * (float) $c->pivot->qty
                    ) * (int) $qty;
                } else {
                    $lineTotal = (int) ($detail->unit_price * $qty);
                }

                $detail->update(['price' => $lineTotal]);
                $subtotal += $lineTotal;

                // Warehouse + aggregate stock, with a stock mutation when it moved.
                if ($detail->product->tracksStock() && $detailQtyChanged) {
                    $delta = $oldBaseQty - $baseQty; // >0: less stock consumed

                    $pw = $warehouseId
                        ? ProductWarehouse::where([
                            'product_id' => $detail->product_id,
                            'warehouse_id' => $warehouseId,
                        ])->lockForUpdate()->first()
                        : null;

                    if ($pw) {
                        $pw->increment('stock', $delta);
                    }
                    $detail->product->increment('stock', $delta);

                    $this->stockMutationService->recordMutation(
                        product: $detail->product,
                        warehouseId: $warehouseId,
                        referenceType: 'transaction',
                        referenceId: $transaction->id,
                        mutationType: $delta >= 0 ? 'in' : 'out',
                        qty: abs($delta),
                        stockBefore: $pw ? (int) $pw->stock - $delta : (int) $detail->product->stock - $delta,
                        stockAfter: $pw ? (int) $pw->stock : (int) $detail->product->stock,
                        notes: "Resolusi konflik {$transaction->invoice}",
                        userId: $userId,
                    );
                }

                // Profit follows the same per-line formula as checkout.
                $totalBuyPrice = $detail->product->is_composite
                    ? $detail->product->components->sum(
                        fn ($c) => $c->buy_price * (float) $c->pivot->qty
                    ) * (int) $qty
                    : $detail->product->buy_price * (int) $qty * (float) ($detail->conversion_factor ?? 1);
                $totalBuyPrice += (int) $detail->modifiers->sum('cost') * (int) $qty;

                $profitLines[] = max(0, $lineTotal - $totalBuyPrice);
            }

            // Profits have no per-detail key; rebuild them one per updated line.
            $transaction->profits()->delete();
            foreach ($profitLines as $profit) {
                $transaction->profits()->create(['total' => $profit]);
            }

            $tax = $this->taxService->calculateTransactionTax(
                $transaction->details->map(fn ($d) => [
                    'line_total' => (int) $d->price,
                    'tax_type' => $d->product?->tax_type ?? 'exclusive',
                    'tax_rate' => (float) ($d->product?->tax_rate ?? 0),
                ])->all(),
                $this->taxService->getDefaultRate($transaction->warehouse?->outlet)
            );

            // Mirror CheckoutFingerprint::fromSyncPayload exactly: same keys,
            // same normalization — otherwise the next flush of the updated
            // queued record would conflict again.
            $transaction->update([
                'tax_total' => $tax['tax_total'],
                'tax_rate' => $tax['tax_rate'],
                'grand_total' => $subtotal + $tax['tax_total'],
                'sync_fingerprint' => CheckoutFingerprint::fromSyncPayload($payload),
            ]);

            return (int) $transaction->grand_total;
        });
    }
}
