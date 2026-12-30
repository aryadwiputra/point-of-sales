<?php

namespace App\Listeners;

use App\Events\TransactionCompleted;
use App\Models\WebhookEndpoint;
use App\Services\WebhookService;

class DispatchTransactionWebhook
{
    public function __construct(
        private readonly WebhookService $webhookService,
    ) {}

    public function handle(TransactionCompleted $event): void
    {
        $transaction = $event->transaction->loadMissing(['customer', 'warehouse', 'details.product']);

        $this->webhookService->dispatchEvent(WebhookEndpoint::EVENT_TRANSACTION_COMPLETED, [
            'id' => $transaction->id,
            'invoice' => $transaction->invoice,
            'warehouse_id' => $transaction->warehouse_id,
            'outlet_id' => $transaction->warehouse?->outlet_id,
            'cashier_id' => $transaction->cashier_id,
            'customer' => $transaction->customer ? [
                'id' => $transaction->customer->id,
                'name' => $transaction->customer->name,
                'phone' => $transaction->customer->no_telp,
            ] : null,
            'payment_method' => $transaction->payment_method,
            'payment_status' => $transaction->payment_status?->value ?? $transaction->payment_status,
            'order_type' => $transaction->order_type?->value ?? $transaction->order_type,
            'source' => $transaction->source?->value ?? $transaction->source,
            'discount' => (int) $transaction->discount,
            'loyalty_discount_total' => (int) $transaction->loyalty_discount_total,
            'customer_voucher_discount' => (int) $transaction->customer_voucher_discount,
            'tax_total' => (int) $transaction->tax_total,
            'shipping_cost' => (int) $transaction->shipping_cost,
            'courier' => $transaction->courier,
            'grand_total' => (int) $transaction->grand_total,
            'discount_approval_status' => $transaction->discount_approval_status,
            'items' => $transaction->details->map(fn ($detail) => [
                'id' => $detail->id,
                'product_id' => $detail->product_id,
                'product_name' => $detail->product?->title,
                'qty' => (int) $detail->qty,
                'unit_price' => (int) $detail->unit_price,
                'price' => (int) $detail->price,
                'discount_total' => (int) $detail->discount_total,
            ])->values()->all(),
            'created_at' => $transaction->created_at?->toISOString(),
        ]);
    }
}
