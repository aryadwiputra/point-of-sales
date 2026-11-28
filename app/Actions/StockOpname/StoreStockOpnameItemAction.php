<?php

namespace App\Actions\StockOpname;

use App\Models\Product;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Services\StockOpnameService;
use Illuminate\Validation\ValidationException;

class StoreStockOpnameItemAction
{
    public function __construct(
        private readonly StockOpnameService $stockOpnameService,
    ) {}

    public function execute(StockOpname $stockOpname, int $productId): StockOpnameItem
    {
        $this->stockOpnameService->ensureDraft($stockOpname);

        $product = Product::findOrFail($productId);

        if ($stockOpname->items()->where('product_id', $product->id)->exists()) {
            throw ValidationException::withMessages([
                'product_id' => 'Produk sudah ada di sesi stock opname ini.',
            ]);
        }

        return $stockOpname->items()->create([
            'product_id' => $product->id,
            'system_stock' => $this->stockOpnameService->systemStockFor($product, $stockOpname->warehouse_id),
        ]);
    }
}
