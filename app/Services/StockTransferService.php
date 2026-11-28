<?php

namespace App\Services;

use App\Enums\DocumentStatus;
use App\Models\ProductWarehouse;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StockTransferService
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
        private readonly StockMutationService $stockMutationService
    ) {}

    public function generateDocumentNumber(): string
    {
        $prefix = 'ST-'.now()->format('Ymd').'-';
        $last = StockTransfer::where('document_number', 'like', $prefix.'%')
            ->orderByDesc('document_number')
            ->value('document_number');

        $next = $last ? (int) Str::afterLast($last, '-') + 1 : 1;

        return $prefix.str_pad((string) $next, 4, '0', STR_PAD_LEFT);
    }

    public function createDraft(array $data, array $items, int $userId): StockTransfer
    {
        $this->ensureWarehouseAccess($userId, $data['source_warehouse_id']);
        $this->ensureWarehouseAccess($userId, $data['destination_warehouse_id']);

        if ($data['source_warehouse_id'] === $data['destination_warehouse_id']) {
            throw ValidationException::withMessages([
                'destination_warehouse_id' => 'Gudang asal dan tujuan harus berbeda.',
            ]);
        }

        // ponytail: retry only on document_number unique collisions (concurrent drafts pick the same next number)
        return retry(3, function () use ($data, $items, $userId) {
            return DB::transaction(function () use ($data, $items, $userId) {
                $transfer = StockTransfer::create([
                    'source_warehouse_id' => $data['source_warehouse_id'],
                    'destination_warehouse_id' => $data['destination_warehouse_id'],
                    'document_number' => $data['document_number'] ?? $this->generateDocumentNumber(),
                    'status' => 'draft',
                    'notes' => $data['notes'] ?? null,
                    'created_by' => $userId,
                ]);

                foreach ($items as $item) {
                    StockTransferItem::create([
                        'stock_transfer_id' => $transfer->id,
                        'product_id' => $item['product_id'],
                        'qty' => $item['qty'],
                    ]);
                }

                $this->auditLogService->log(
                    event: 'stock_transfer.created',
                    module: 'stock',
                    auditable: $transfer,
                    description: 'Transfer stok '.$transfer->document_number.' dibuat.',
                    after: [
                        'document_number' => $transfer->document_number,
                        'source_warehouse_id' => $transfer->source_warehouse_id,
                        'destination_warehouse_id' => $transfer->destination_warehouse_id,
                        'status' => 'draft',
                        'total_items' => count($items),
                    ],
                    meta: ['stock_transfer_id' => $transfer->id],
                );

                return $transfer;
            });
        }, 0, function ($e) {
            return $e instanceof QueryException && str_contains($e->getMessage(), 'document_number');
        });
    }

    public function send(StockTransfer $transfer, int $userId): void
    {
        DB::transaction(function () use ($transfer, $userId) {
            // ponytail: lock the transfer row and re-check status inside the transaction (prevents double-send / send-after-cancel races)
            $transfer = StockTransfer::whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            $this->ensureWarehouseAccess($userId, $transfer->source_warehouse_id);

            if (! $transfer->isDraft()) {
                throw ValidationException::withMessages([
                    'transfer' => 'Hanya transfer dengan status draft yang bisa dikirim.',
                ]);
            }

            $transfer->load('items.product');
            $before = $transfer->replicate();

            // Validate stock availability and decrement source warehouse stock (locked rows)
            foreach ($transfer->items as $item) {
                $pw = ProductWarehouse::where([
                    'product_id' => $item->product_id,
                    'warehouse_id' => $transfer->source_warehouse_id,
                ])->lockForUpdate()->first();

                $available = $pw ? (int) $pw->stock : 0;
                if ($available < $item->qty) {
                    throw ValidationException::withMessages([
                        'transfer' => "Stok {$item->product->title} tidak mencukupi di gudang asal (tersedia: {$available}).",
                    ]);
                }

                $stockAfter = $available - $item->qty;
                if ($pw) {
                    $pw->decrement('stock', $item->qty);
                }
                $item->product->decrement('stock', $item->qty);

                $this->stockMutationService->recordMutation(
                    product: $item->product,
                    warehouseId: $transfer->source_warehouse_id,
                    referenceType: 'stock_transfer',
                    referenceId: $transfer->id,
                    mutationType: 'out',
                    qty: $item->qty,
                    stockBefore: $available,
                    stockAfter: $stockAfter,
                    notes: 'Transfer ke '.$transfer->destinationWarehouse->code,
                    userId: $userId,
                );
            }

            $transfer->update([
                'status' => 'in_transit',
            ]);

            $this->auditLogService->log(
                event: 'stock_transfer.sent',
                module: 'stock',
                auditable: $transfer,
                description: 'Transfer stok '.$transfer->document_number.' dikirim.',
                before: ['status' => $before->status?->value],
                after: ['status' => 'in_transit'],
                meta: ['stock_transfer_id' => $transfer->id],
            );
        });
    }

    public function receive(StockTransfer $transfer, int $userId): void
    {
        DB::transaction(function () use ($transfer, $userId) {
            // ponytail: lock the transfer row and re-check status inside the transaction (prevents double-receive)
            $transfer = StockTransfer::whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            $this->ensureWarehouseAccess($userId, $transfer->destination_warehouse_id);

            if (! $transfer->isInTransit()) {
                throw ValidationException::withMessages([
                    'transfer' => 'Hanya transfer dengan status in_transit yang bisa diterima.',
                ]);
            }

            $transfer->load('items.product');
            $before = $transfer->replicate();

            // Increment destination warehouse stock + legacy stock
            foreach ($transfer->items as $item) {
                $product = $item->product;
                $stockBefore = (int) $product->stock;

                // ponytail: firstOrCreate (NOT updateOrCreate with stock=0, which would reset an existing row)
                ProductWarehouse::firstOrCreate(
                    ['product_id' => $item->product_id, 'warehouse_id' => $transfer->destination_warehouse_id],
                    ['stock' => 0]
                )->increment('stock', $item->qty);

                $product->increment('stock', $item->qty);

                $this->stockMutationService->recordMutation(
                    product: $product,
                    warehouseId: $transfer->destination_warehouse_id,
                    referenceType: 'stock_transfer',
                    referenceId: $transfer->id,
                    mutationType: 'in',
                    qty: $item->qty,
                    stockBefore: $stockBefore,
                    stockAfter: (int) $product->stock,
                    notes: 'Transfer dari '.$transfer->sourceWarehouse->code,
                    userId: $userId,
                );
            }

            $transfer->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);

            $this->auditLogService->log(
                event: 'stock_transfer.received',
                module: 'stock',
                auditable: $transfer,
                description: 'Transfer stok '.$transfer->document_number.' diterima.',
                before: ['status' => $before->status?->value],
                after: ['status' => 'completed'],
                meta: ['stock_transfer_id' => $transfer->id],
            );
        });
    }

    public function cancel(StockTransfer $transfer, int $userId): void
    {
        DB::transaction(function () use ($transfer, $userId) {
            // ponytail: lock the transfer row and re-check status inside the transaction (prevents cancel-after-complete races)
            $transfer = StockTransfer::whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            $this->ensureWarehouseAccess($userId, $transfer->source_warehouse_id);

            if (! in_array($transfer->status, [DocumentStatus::Draft, DocumentStatus::InTransit], true)) {
                throw ValidationException::withMessages([
                    'transfer' => 'Hanya transfer draft atau in_transit yang bisa dibatalkan.',
                ]);
            }

            $before = $transfer->replicate();
            $returnStock = $transfer->isInTransit();

            // If sent but not received, return stock to source
            if ($returnStock) {
                $transfer->load('items.product');

                foreach ($transfer->items as $item) {
                    $product = $item->product;

                    // ponytail: firstOrCreate (NOT updateOrCreate with stock=0, which would reset an existing row)
                    ProductWarehouse::firstOrCreate(
                        ['product_id' => $item->product_id, 'warehouse_id' => $transfer->source_warehouse_id],
                        ['stock' => 0]
                    )->increment('stock', $item->qty);

                    $product->increment('stock', $item->qty);
                }
            }

            $transfer->update(['status' => 'cancelled']);

            $this->auditLogService->log(
                event: 'stock_transfer.cancelled',
                module: 'stock',
                auditable: $transfer,
                description: 'Transfer stok '.$transfer->document_number.' dibatalkan.'.($returnStock ? ' Stok dikembalikan ke gudang asal.' : ''),
                before: ['status' => $before->status?->value],
                after: ['status' => 'cancelled'],
                meta: ['stock_transfer_id' => $transfer->id],
            );
        });
    }

    private function ensureWarehouseAccess(int $userId, int $warehouseId): void
    {
        $user = User::findOrFail($userId);
        $warehouse = Warehouse::findOrFail($warehouseId);

        abort_unless($this->outletAccessService->canUseWarehouse($user, $warehouse), 403);
    }
}
