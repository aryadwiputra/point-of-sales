<?php

namespace App\Listeners;

use App\Events\StockMutated;
use App\Models\WebhookEndpoint;
use App\Services\WebhookService;

class DispatchStockWebhook
{
    public function __construct(
        private readonly WebhookService $webhookService,
    ) {}

    public function handle(StockMutated $event): void
    {
        $mutation = $event->mutation->loadMissing(['product', 'warehouse']);

        $this->webhookService->dispatchEvent(WebhookEndpoint::EVENT_STOCK_UPDATED, [
            'mutation_id' => $mutation->id,
            'product_id' => $mutation->product_id,
            'product_name' => $mutation->product?->title,
            'warehouse_id' => $mutation->warehouse_id,
            'warehouse_name' => $mutation->warehouse?->name,
            'mutation_type' => $mutation->mutation_type,
            'qty' => (int) $mutation->qty,
            'stock_before' => (int) $mutation->stock_before,
            'stock_after' => (int) $mutation->stock_after,
            'reference_type' => $mutation->reference_type,
            'reference_id' => $mutation->reference_id,
            'notes' => $mutation->notes,
            'created_by' => $mutation->created_by,
            'occurred_at' => $mutation->created_at?->toISOString(),
        ]);
    }
}
