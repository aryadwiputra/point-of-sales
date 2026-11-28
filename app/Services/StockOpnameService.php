<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StockOpnameService
{
    public function __construct(
        private readonly StockMutationService $stockMutationService,
    ) {}

    public function generateCode(): string
    {
        do {
            $code = 'SO-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));
        } while (StockOpname::where('code', $code)->exists());

        return $code;
    }

    public function ensureDraft(StockOpname $stockOpname): void
    {
        if (! $stockOpname->isDraft()) {
            throw ValidationException::withMessages([
                'stock_opname' => 'Sesi stock opname yang sudah final tidak dapat diubah.',
            ]);
        }
    }

    public function ensureItemBelongsToOpname(StockOpname $stockOpname, StockOpnameItem $item): void
    {
        if ($item->stock_opname_id !== $stockOpname->id) {
            abort(404);
        }
    }

    public function systemStockFor(Product $product, ?int $warehouseId): int
    {
        if (! $warehouseId) {
            return 0;
        }

        $warehouse = $product->warehouses()->where('warehouse_id', $warehouseId)->first();

        return (int) ($warehouse?->pivot->stock ?? 0);
    }

    public function ensureAdjustmentReasons(StockOpname $stockOpname): void
    {
        foreach ($stockOpname->items as $item) {
            if ($item->difference !== null && $item->difference !== 0 && blank($item->adjustment_reason)) {
                throw ValidationException::withMessages([
                    'finalize' => 'Masih ada item selisih yang belum memiliki alasan adjustment.',
                ]);
            }
        }
    }

    public function applyItemAdjustment(StockOpname $stockOpname, StockOpnameItem $item, ?int $userId): void
    {
        if ($item->physical_stock === null) {
            return;
        }

        $product = $item->product()->lockForUpdate()->first();

        if (! $product) {
            return;
        }

        $stockAfter = (int) $item->physical_stock;

        if ($stockOpname->warehouse_id) {
            $before = ProductWarehouse::where([
                'product_id' => $product->id,
                'warehouse_id' => $stockOpname->warehouse_id,
            ])->lockForUpdate()->first();

            $stockBefore = (int) ($before?->stock ?? 0);

            ProductWarehouse::updateOrCreate(
                ['product_id' => $product->id, 'warehouse_id' => $stockOpname->warehouse_id],
                ['stock' => $stockAfter]
            );

            $product->update(['stock' => $product->stockTotal()]);
        } else {
            $stockBefore = (int) $product->stock;
            $product->update(['stock' => $stockAfter]);
        }

        $this->stockMutationService->recordStockOpnameAdjustment(
            product: $product,
            stockOpname: $stockOpname,
            stockBefore: $stockBefore,
            stockAfter: $stockAfter,
            reason: $item->adjustment_reason,
            userId: $userId,
        );
    }

    public function auditMeta(StockOpname $stockOpname): array
    {
        return [
            'code' => $stockOpname->code,
            'notes' => $stockOpname->notes,
            'items' => $stockOpname->items->map(fn (StockOpnameItem $item) => [
                'product_id' => $item->product_id,
                'product_title' => $item->product?->title,
                'stock_before' => (int) $item->system_stock,
                'stock_after' => $item->physical_stock !== null ? (int) $item->physical_stock : null,
                'difference' => $item->difference !== null ? (int) $item->difference : null,
                'reason' => $item->adjustment_reason,
                'reference' => $stockOpname->code,
            ])->values()->all(),
        ];
    }
}
