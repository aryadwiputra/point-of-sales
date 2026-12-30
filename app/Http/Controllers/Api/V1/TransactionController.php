<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Transaction\PreviewPricingRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Cart;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\Transaction;
use App\Queries\Transactions\TransactionIndexQuery;
use App\Services\AuditLogService;
use App\Services\CashierShiftService;
use App\Services\LoyaltyService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class TransactionController extends Controller
{
    use ApiResponder;

    public function __construct(
        protected readonly TransactionIndexQuery $transactionIndexQuery,
        protected readonly CashierShiftService $cashierShiftService,
        protected readonly PricingService $pricingService,
        protected readonly LoyaltyService $loyaltyService,
        protected readonly AuditLogService $auditLogService,
    ) {}

    /**
     * GET /api/v1/transactions
     * Paginated transaction history with filters.
     */
    public function listTransactions(Request $request): JsonResponse
    {
        $filters = [
            'invoice' => $request->input('invoice'),
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'warehouse_id' => $request->input('warehouse_id'),
            'source' => $request->input('source'),
        ];

        $transactions = $this->transactionIndexQuery->paginate(
            $request->user(),
            $filters,
            $this->perPage(),
        );

        return $this->paginated($transactions);
    }

    /**
     * GET /api/v1/transactions/{invoice}
     * Transaction detail with items.
     */
    public function show(Request $request, string $invoice): JsonResponse
    {
        $transaction = $this->transactionIndexQuery->findByInvoice($invoice, [
            'details.product',
            'details.pricingRule',
            'cashier',
            'customer',
            'warehouse',
            'receivable',
            'bankAccount',
            'tenders',
        ]);

        if (! $transaction) {
            return $this->notFound('Transaksi tidak ditemukan.');
        }

        $this->ensureTransactionAccess($request, $transaction);

        return $this->ok($transaction);
    }

    /**
     * GET /api/v1/transactions/{invoice}/status
     * Payment status only (lightweight polling endpoint).
     */
    public function status(Request $request, $invoice): JsonResponse
    {
        $transaction = $this->transactionIndexQuery->findByInvoice($invoice);

        if (! $transaction) {
            return $this->notFound('Transaksi tidak ditemukan.');
        }

        $this->ensureTransactionAccess($request, $transaction);

        return $this->ok([
            'payment_status' => $transaction->payment_status?->value,
            'payment_method' => $transaction->payment_method,
        ]);
    }

    /**
     * GET /api/v1/transactions/{invoice}/qr
     * QRIS code as SVG image payload.
     */
    public function qrImage(Request $request, string $invoice): JsonResponse
    {
        $transaction = $this->transactionIndexQuery->findByInvoice($invoice);

        if (! $transaction) {
            return $this->notFound('Transaksi tidak ditemukan.');
        }

        $this->ensureTransactionAccess($request, $transaction);

        if (! filled($transaction->qr_string)) {
            return $this->notFound('Transaksi ini tidak memiliki QR code.');
        }

        return $this->ok([
            'qr_string' => $transaction->qr_string,
            'qr_svg' => base64_encode(
                QrCode::format('svg')->size(300)->margin(2)->generate($transaction->qr_string)
            ),
        ]);
    }

    /**
     * POST /api/v1/transactions/pricing-preview
     * Preview pricing/loyalty totals for the active cart.
     */
    public function previewPricing(PreviewPricingRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $customer = isset($validated['customer_id'])
            ? Customer::find($validated['customer_id'])
            : null;
        $voucher = isset($validated['customer_voucher_id'])
            ? CustomerVoucher::find($validated['customer_voucher_id'])
            : null;
        $activeShift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $activeShift?->loadMissing('warehouse.outlet');

        $carts = Cart::with('product.category')
            ->where('cashier_id', $request->user()->id)
            ->active()
            ->latest()
            ->get();

        $pricingPreview = $this->pricingService->previewCart(
            $carts,
            $customer,
            null,
            $activeShift?->warehouse?->outlet
        );

        return $this->ok($this->loyaltyService->previewCheckout($pricingPreview, $customer, [
            'manual_discount' => (int) ($validated['discount'] ?? 0),
            'shipping_cost' => (int) ($validated['shipping_cost'] ?? 0),
            'redeem_points' => (int) ($validated['redeem_points'] ?? 0),
            'voucher' => $voucher,
        ], null, $activeShift?->warehouse?->outlet));
    }

    /**
     * POST /api/v1/transactions/{transaction}/confirm-payment
     * Confirm a pending bank transfer payment. Requires step-up.
     */
    public function confirmPayment(Request $request, Transaction $transaction): JsonResponse
    {
        $this->ensureTransactionAccess($request, $transaction);

        if ($transaction->payment_status === PaymentStatus::Paid) {
            return $this->error('Transaksi sudah dibayar.', 422);
        }

        if ($transaction->payment_method !== 'bank_transfer') {
            return $this->error('Hanya transaksi transfer bank yang dapat dikonfirmasi pembayarannya.', 422);
        }

        if (! $transaction->bank_account_id) {
            return $this->error('Transaksi transfer bank belum memiliki rekening tujuan.', 422);
        }

        if (! in_array($transaction->payment_status, [PaymentStatus::Pending, PaymentStatus::PendingApproval], true)) {
            return $this->error('Status transaksi tidak dapat dikonfirmasi saat ini.', 422);
        }

        $beforeStatus = $transaction->payment_status?->value;
        $transaction->update([
            'payment_status' => PaymentStatus::Paid->value,
        ]);

        $this->auditLogService->log(
            event: 'transaction.payment_confirmed',
            module: 'transactions',
            auditable: $transaction,
            description: "Pembayaran untuk invoice {$transaction->invoice} dikonfirmasi.",
            before: [
                'invoice' => $transaction->invoice,
                'payment_method' => $transaction->payment_method,
                'payment_status' => $beforeStatus,
                'bank_account_id' => $transaction->bank_account_id,
            ],
            after: [
                'invoice' => $transaction->invoice,
                'payment_method' => $transaction->payment_method,
                'payment_status' => 'paid',
                'bank_account_id' => $transaction->bank_account_id,
            ],
            meta: [
                'invoice' => $transaction->invoice,
                'bank_account_id' => $transaction->bank_account_id,
            ],
        );

        return $this->ok($transaction->fresh(), "Pembayaran untuk invoice {$transaction->invoice} berhasil dikonfirmasi.");
    }

    protected function ensureTransactionAccess(Request $request, Transaction $transaction, string $ability = 'view'): void
    {
        abort_unless(Gate::forUser($request->user())->allows($ability, $transaction), 404);
    }
}
