<?php

namespace App\Http\Controllers\Api\V1\Pos\Concerns;

use App\Enums\TransactionSource;
use App\Http\Requests\Pos\CheckoutRequest;
use App\Http\Resources\TransactionResource;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\DiscountApprovalLog;
use App\Models\PaymentSetting;
use App\Models\TransactionTender;
use App\Services\Payments\PaymentGatewayManager;
use App\Support\Checkout\CheckoutContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

trait HandlesPosCheckout
{
    public function checkout(Request $request, PaymentGatewayManager $paymentGatewayManager): JsonResponse
    {
        $validated = Validator::make(
            $request->all(),
            (new CheckoutRequest)->rules(),
            (new CheckoutRequest)->messages(),
            (new CheckoutRequest)->attributes(),
        )->validate();

        return $this->performCheckout($request, $paymentGatewayManager, $validated);
    }

    protected function performCheckout(Request $request, PaymentGatewayManager $paymentGatewayManager, array $validated): JsonResponse
    {
        $paymentMethod = $validated['payment_method'] ?? 'cash';
        $isPayLater = $paymentMethod === 'pay_later';
        $tenderInput = $validated['tenders'] ?? [];
        $useTenders = ! $isPayLater && $tenderInput !== [];
        // Saat tenders aktif, metode pembayaran dihitung dari tenders oleh
        // CheckoutService — jangan paksa gateway dari payment_method.
        $paymentGateway = ! $isPayLater && ! $useTenders && $paymentMethod !== 'cash'
            ? $paymentMethod
            : null;
        $activeShift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $activeShift?->load('warehouse.outlet');
        $outlet = $activeShift?->warehouse?->outlet;

        if ($isPayLater && ! $request->filled('due_date')) {
            return $this->error('Tanggal jatuh tempo wajib diisi untuk nota barang.', 422);
        }

        if ($paymentGateway) {
            $paymentSetting = PaymentSetting::forOutlet($outlet);
            $gatewayReady = $paymentSetting && ($paymentGateway === 'qris'
                ? $paymentSetting->isGatewayReady(PaymentSetting::GATEWAY_MIDTRANS)
                    || $paymentSetting->isGatewayReady(PaymentSetting::GATEWAY_XENDIT)
                : $paymentSetting->isGatewayReady($paymentGateway));

            if (! $gatewayReady) {
                return $this->error('Gateway pembayaran belum dikonfigurasi.', 422);
            }
        }

        $isCashPayment = ! $paymentGateway && ! $isPayLater && ! $useTenders;
        $cashAmount = $isCashPayment ? max(0, (int) $validated['cash'] ?? 0) : 0;
        $customer = isset($validated['customer_id']) ? Customer::find($validated['customer_id']) : null;
        $voucher = isset($validated['customer_voucher_id']) ? CustomerVoucher::find($validated['customer_voucher_id']) : null;
        $manualDiscount = max(0, (int) ($validated['discount'] ?? 0));

        $context = new CheckoutContext(
            userId: $request->user()->id,
            customer: $customer,
            voucher: $voucher,
            manualDiscount: $manualDiscount,
            shippingCost: max(0, (int) ($validated['shipping_cost'] ?? 0)),
            courier: $validated['courier'] ?? null,
            requestedRedeemPoints: max(0, (int) ($validated['redeem_points'] ?? 0)),
            isPayLater: $isPayLater,
            dueDate: $validated['due_date'] ?? null,
            orderType: $validated['order_type'] ?? null,
            note: isset($validated['note']) ? trim($validated['note']) ?: null : null,
            customerNpwp: $validated['customer_npwp'] ?? null,
            isCashPayment: $isCashPayment,
            cashAmount: $cashAmount,
            paymentGateway: $paymentGateway,
            useTenders: $useTenders,
            tenderInput: $tenderInput,
            outlet: $outlet,
            bankAccountId: $validated['bank_account_id'] ?? null,
            clientUuid: $validated['client_uuid'] ?? null,
            syncFingerprint: $validated['sync_fingerprint'] ?? null,
            onlyCartIds: array_map('intval', (array) $request->input('only_cart_ids', [])) ?: null,
            // Default `pos`: endpoint ini dipakai perangkat POS (mobile/online).
            // `api` dipakai integrasi eksternal eksplisit (mis. marketplace).
            source: TransactionSource::tryFrom($validated['source'] ?? '') ?? TransactionSource::Pos,
        );

        try {
            $result = $this->checkoutService->execute($context);
            $transaction = $result->transaction;
        } catch (ValidationException $e) {
            return $this->validationError($e->errors(), $e->getMessage());
        } catch (HttpException $e) {
            if ($e->getMessage() === 'Keranjang kosong.') {
                return $this->error('Keranjang kosong.', 422);
            }

            throw $e;
        }

        if ($transaction->discount > 0 && $transaction->needsDiscountApproval()) {
            $transaction->update([
                'discount_approval_status' => 'pending',
                'payment_status' => 'pending_approval',
            ]);

            DiscountApprovalLog::create([
                'transaction_id' => $transaction->id,
                'cashier_id' => $request->user()->id,
                'requested_discount' => $manualDiscount,
                'status' => 'pending',
            ]);

            return $this->ok(
                new TransactionResource($transaction->load('details.product', 'customer', 'cashier', 'tenders')),
                'Transaksi menunggu approval supervisor.',
                202
            );
        }

        if ($useTenders) {
            $gatewayTenders = $transaction->tenders()
                ->whereIn('method', [TransactionTender::METHOD_MIDTRANS, TransactionTender::METHOD_XENDIT, TransactionTender::METHOD_QRIS])
                ->where('payment_status', TransactionTender::STATUS_PENDING)
                ->get();

            try {
                $paymentSetting ??= PaymentSetting::forOutlet($outlet);
                foreach ($gatewayTenders as $tender) {
                    $paymentResponse = $paymentGatewayManager->createTenderPayment($transaction, $tender, $paymentSetting);
                    $tender->update([
                        'payment_reference' => $paymentResponse['reference'] ?? null,
                        'payment_url' => $paymentResponse['payment_url'] ?? null,
                        'qr_string' => $paymentResponse['qr_string'] ?? null,
                    ]);
                }

                if ($gatewayTenders->count() === 1) {
                    $transaction->update($gatewayTenders->first()->only(['payment_reference', 'payment_url', 'qr_string']));
                }
            } catch (\Throwable $e) {
                $transaction->update(['payment_status' => 'pending']);
            }
        } elseif ($paymentGateway) {
            try {
                $paymentResponse = $paymentGateway === 'qris'
                    ? $paymentGatewayManager->createQrisPayment($transaction, $paymentSetting)
                    : $paymentGatewayManager->createPayment($transaction, $paymentGateway, $paymentSetting);

                $transaction->update([
                    'payment_method' => $paymentGateway === 'qris'
                        ? ($paymentResponse['raw']['payment_type'] ?? 'qris')
                        : $paymentGateway,
                    'payment_reference' => $paymentResponse['reference'] ?? null,
                    'payment_url' => $paymentResponse['payment_url'] ?? null,
                    'qr_string' => $paymentResponse['qr_string'] ?? null,
                ]);
            } catch (\Throwable $e) {
                $transaction->update(['payment_status' => 'pending']);
            }
        }

        $resource = new TransactionResource($transaction->load('details.product', 'customer', 'cashier', 'warehouse', 'tenders'));

        if ($paymentGateway === 'qris') {
            $data = $resource->toArray(request());
            $data['payment_method'] = $transaction->payment_method;

            return $this->created($data, 'Transaksi berhasil — scan QR untuk membayar');
        }

        return $this->created(
            $resource,
            'Transaksi berhasil'
        );
    }
}
