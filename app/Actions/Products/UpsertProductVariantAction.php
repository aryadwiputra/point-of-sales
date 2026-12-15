<?php

namespace App\Actions\Products;

use App\Data\Products\ProductVariantData;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ProductVariantWarehouse;
use App\Models\Warehouse;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class UpsertProductVariantAction
{
    public function __construct(
        private readonly AuditLogService $auditLogService
    ) {}

    public function create(ProductVariantData $data): ProductVariant
    {
        return DB::transaction(function () use ($data): ProductVariant {
            $product = Product::lockForUpdate()->findOrFail($data->productId);
            $warehouseId = $this->resolveWarehouseId($data->warehouseId);

            $imageFilename = null;
            if ($data->image) {
                $data->image->storeAs('public/products', $data->image->hashName());
                $imageFilename = $data->image->hashName();
            }

            $variant = ProductVariant::create([
                'product_id' => $product->id,
                'sku' => $data->sku,
                'barcode' => $data->barcode,
                'option_signature' => $data->optionSignature,
                'options' => $data->options,
                'buy_price' => $data->buyPrice,
                'sell_price' => $data->sellPrice,
                'stock' => $data->stock,
                'image' => $imageFilename,
                'is_active' => true,
            ]);

            if ($warehouseId) {
                ProductVariantWarehouse::updateOrCreate(
                    ['product_variant_id' => $variant->id, 'warehouse_id' => $warehouseId],
                    ['stock' => $data->stock]
                );
            }

            $this->syncProductAggregateStock($product);

            $this->auditLogService->log(
                event: 'product.variant_created',
                module: 'products',
                auditable: $variant,
                description: 'Varian produk dibuat.',
                after: [
                    'product_id' => $product->id,
                    'sku' => $variant->sku,
                    'options' => $variant->options,
                    'stock' => $variant->stock,
                ]
            );

            return $variant->fresh(['warehouses']);
        });
    }

    public function update(ProductVariant $variant, ProductVariantData $data): ProductVariant
    {
        return DB::transaction(function () use ($variant, $data): ProductVariant {
            $product = Product::lockForUpdate()->findOrFail($data->productId);
            $lockedVariant = ProductVariant::lockForUpdate()->findOrFail($variant->id);
            $warehouseId = $this->resolveWarehouseId($data->warehouseId);

            $before = [
                'sku' => $lockedVariant->sku,
                'buy_price' => $lockedVariant->buy_price,
                'sell_price' => $lockedVariant->sell_price,
                'stock' => $lockedVariant->stock,
            ];

            $imageFilename = $lockedVariant->image;
            if ($data->image) {
                if ($imageFilename) {
                    Storage::disk('local')->delete('public/products/'.$imageFilename);
                }
                $data->image->storeAs('public/products', $data->image->hashName());
                $imageFilename = $data->image->hashName();
            }

            if ($warehouseId) {
                $pivot = ProductVariantWarehouse::where('product_variant_id', $lockedVariant->id)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();

                if ($pivot) {
                    $pivot->update(['stock' => $data->stock]);
                } else {
                    ProductVariantWarehouse::create([
                        'product_variant_id' => $lockedVariant->id,
                        'warehouse_id' => $warehouseId,
                        'stock' => $data->stock,
                    ]);
                }

                $totalVariantStock = (int) ProductVariantWarehouse::where('product_variant_id', $lockedVariant->id)->sum('stock');
            } else {
                $totalVariantStock = $data->stock;
            }

            $lockedVariant->update([
                'sku' => $data->sku,
                'barcode' => $data->barcode,
                'option_signature' => $data->optionSignature,
                'options' => $data->options,
                'buy_price' => $data->buyPrice,
                'sell_price' => $data->sellPrice,
                'stock' => $totalVariantStock,
                'image' => $imageFilename,
            ]);

            $this->syncProductAggregateStock($product);

            $this->auditLogService->log(
                event: 'product.variant_updated',
                module: 'products',
                auditable: $lockedVariant,
                description: 'Varian produk diperbarui.',
                before: $before,
                after: [
                    'sku' => $lockedVariant->sku,
                    'buy_price' => $lockedVariant->buy_price,
                    'sell_price' => $lockedVariant->sell_price,
                    'stock' => $lockedVariant->stock,
                ]
            );

            return $lockedVariant->fresh(['warehouses']);
        });
    }

    private function resolveWarehouseId(?int $warehouseId): ?int
    {
        if ($warehouseId) {
            return $warehouseId;
        }

        return Warehouse::query()->orderBy('id')->value('id');
    }

    private function syncProductAggregateStock(Product $product): void
    {
        $total = (int) ProductVariant::where('product_id', $product->id)
            ->where('is_active', true)
            ->sum('stock');

        $product->update(['stock' => $total]);
    }
}
