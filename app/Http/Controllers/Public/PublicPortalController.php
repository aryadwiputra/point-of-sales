<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\LoyaltyPointHistory;
use App\Models\PaymentSetting;
use App\Models\Receivable;
use App\Models\Transaction;
use App\Services\LoyaltyService;
use App\Services\Payments\PaymentGatewayManager;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicPortalController extends Controller
{
    public function __construct(
        private readonly LoyaltyService $loyaltyService,
    ) {}

    public function showTransaction(Request $request, $invoice)
    {
        $transaction = Transaction::where('invoice', $invoice)
            ->where('access_token', $request->token)
            ->with(['details.product', 'customer', 'receivable', 'cashier:id,name'])
            ->firstOrFail();

        return Inertia::render('Public/TransactionDetail', [
            'transaction' => [
                'invoice' => $transaction->invoice,
                'created_at' => $transaction->created_at?->toISOString(),
                'payment_method' => $transaction->payment_method,
                'payment_status' => $transaction->payment_status?->value,
                'grand_total' => (int) $transaction->grand_total,
                'discount' => (int) $transaction->discount,
                'shipping_cost' => (int) $transaction->shipping_cost,
                'tax_total' => (int) $transaction->tax_total,
                'cash' => (int) $transaction->cash,
                'change' => (int) $transaction->change,
                'customer_name' => $transaction->customer?->name ?? 'Umum',
                'cashier_name' => $transaction->cashier?->name ?? '-',
                'details' => $transaction->details->map(fn ($d) => [
                    'product_title' => $d->product?->title ?? '-',
                    'qty' => $d->qty,
                    'price' => (int) $d->price,
                ]),
                'receivable' => $transaction->receivable ? [
                    'id' => $transaction->receivable->id,
                    'total' => (int) $transaction->receivable->total,
                    'paid' => (int) $transaction->receivable->paid,
                    'due_date' => $transaction->receivable->due_date?->toISOString(),
                    'status' => $transaction->receivable->status?->value,
                    'remaining' => max(0, (int) $transaction->receivable->total - (int) $transaction->receivable->paid),
                ] : null,
            ],
            'token' => $request->token,
        ])->toResponse($request)->header('Cache-Control', 'no-store, max-age=0');
    }

    /**
     * Portal pelanggan: riwayat pesanan, voucher, dan poin dalam satu halaman.
     * Diakses lewat portal_token customer (UUID v4, tanpa login).
     */
    public function showCustomer(Request $request, string $token)
    {
        $customer = Customer::where('portal_token', $token)->firstOrFail();

        $vouchers = $customer->vouchers()
            ->orderByRaw('CASE WHEN is_used = 0 AND is_active = 1 THEN 0 ELSE 1 END')
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (CustomerVoucher $voucher) => $this->loyaltyService->serializeVoucher($voucher));

        $pointHistories = $customer->loyaltyPointHistories()
            ->latest('id')
            ->limit(30)
            ->get()
            ->map(fn (LoyaltyPointHistory $history) => [
                'id' => $history->id,
                'type' => $history->type,
                'points_delta' => (int) $history->points_delta,
                'balance_after' => (int) $history->balance_after,
                'amount_delta' => (int) $history->amount_delta,
                'reference' => $history->reference,
                'notes' => $history->notes,
                'created_at' => $history->created_at?->toISOString(),
            ]);

        $orders = $customer->transactions()
            ->latest('id')
            ->limit(30)
            ->get()
            ->map(fn (Transaction $transaction) => [
                'invoice' => $transaction->invoice,
                'created_at' => $transaction->created_at?->toISOString(),
                'grand_total' => (int) $transaction->grand_total,
                'payment_method' => $transaction->payment_method,
                'payment_status' => $transaction->payment_status?->value,
                'order_type' => $transaction->order_type?->value,
                'access_token' => $transaction->access_token,
            ]);

        return Inertia::render('Public/CustomerPortal', [
            'customer' => [
                'name' => $customer->name,
                'member_code' => $customer->member_code,
                'is_loyalty_member' => (bool) $customer->is_loyalty_member,
                'loyalty_tier' => $customer->loyalty_tier,
                'loyalty_points' => (int) $customer->loyalty_points,
                'loyalty_total_spent' => (int) $customer->loyalty_total_spent,
                'loyalty_transaction_count' => (int) $customer->loyalty_transaction_count,
                'loyalty_member_since' => $customer->loyalty_member_since?->toISOString(),
            ],
            'vouchers' => $vouchers,
            'pointHistories' => $pointHistories,
            'orders' => $orders,
        ])->toResponse($request)->header('Cache-Control', 'no-store, max-age=0');
    }

    public function payReceivable(Request $request, Receivable $receivable)
    {
        $transaction = $receivable->transaction()->with('warehouse.outlet')->firstOrFail();
        abort_if($transaction->access_token !== $request->token, 403);

        $paymentGateway = app(PaymentGatewayManager::class);
        $paymentSetting = PaymentSetting::forOutlet($transaction->warehouse?->outlet);
        $gateway = $paymentSetting?->default_gateway ?? 'midtrans';

        if (! $paymentSetting || ! $paymentSetting->isGatewayReady($gateway)) {
            return back()->with('error', 'Gateway pembayaran belum dikonfigurasi.');
        }

        $response = $paymentGateway->createPayment($transaction, $gateway, $paymentSetting);

        if (isset($response['payment_url'])) {
            $transaction->update([
                'payment_reference' => $response['reference'] ?? null,
                'payment_url' => $response['payment_url'] ?? null,
            ]);
        }

        if (isset($response['payment_url'])) {
            return redirect($response['payment_url']);
        }

        return back()->with('error', 'Gagal memproses pembayaran.');
    }
}
