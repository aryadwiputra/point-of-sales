<?php

namespace App\Actions\Products;

use App\Models\Product;
use App\Models\ProductImage;
use App\Services\AuditLogService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class SyncProductGalleryAction
{
    public function __construct(
        private readonly AuditLogService $auditLogService
    ) {}

    /**
     * @param  array<int, UploadedFile>  $files
     */
    public function addImages(Product $product, array $files, ?int $primaryIndex = null): void
    {
        DB::transaction(function () use ($product, $files, $primaryIndex): void {
            $hasExistingPrimary = $product->images()->where('is_primary', true)->exists();
            $nextSort = (int) ($product->images()->max('sort_order') ?? -1) + 1;

            foreach (array_values($files) as $idx => $file) {
                $file->storeAs('public/products', $file->hashName());
                $shouldBePrimary = $primaryIndex !== null
                    ? $idx === $primaryIndex
                    : (! $hasExistingPrimary && $idx === 0);

                if ($shouldBePrimary) {
                    $product->images()->update(['is_primary' => false]);
                    $hasExistingPrimary = true;
                }

                $product->images()->create([
                    'image' => $file->hashName(),
                    'sort_order' => $nextSort++,
                    'is_primary' => $shouldBePrimary,
                ]);
            }

            $this->syncPrimaryToProduct($product);

            $this->auditLogService->log(
                event: 'product.gallery_updated',
                module: 'products',
                auditable: $product,
                description: 'Galeri gambar produk ditambahkan.'
            );
        });
    }

    /**
     * @param  array<int, int>  $orderedIds
     */
    public function reorderAndSetPrimary(Product $product, array $orderedIds, ?int $primaryImageId = null): void
    {
        DB::transaction(function () use ($product, $orderedIds, $primaryImageId): void {
            foreach (array_values($orderedIds) as $position => $imageId) {
                $product->images()
                    ->where('id', $imageId)
                    ->update(['sort_order' => $position]);
            }

            if ($primaryImageId !== null) {
                $product->images()->update(['is_primary' => false]);
                $product->images()
                    ->where('id', $primaryImageId)
                    ->update(['is_primary' => true]);
            }

            $this->syncPrimaryToProduct($product);

            $this->auditLogService->log(
                event: 'product.gallery_reordered',
                module: 'products',
                auditable: $product,
                description: 'Urutan dan gambar utama produk diperbarui.'
            );
        });
    }

    public function removeImage(Product $product, ProductImage $image): void
    {
        DB::transaction(function () use ($product, $image): void {
            $filename = $image->image;
            $wasPrimary = $image->is_primary;

            $image->delete();

            if ($filename) {
                Storage::disk('local')->delete('public/products/'.$filename);
            }

            if ($wasPrimary) {
                $next = $product->images()->orderBy('sort_order')->orderBy('id')->first();
                if ($next) {
                    $next->update(['is_primary' => true]);
                }
            }

            $this->syncPrimaryToProduct($product);

            $this->auditLogService->log(
                event: 'product.gallery_image_removed',
                module: 'products',
                auditable: $product,
                description: 'Gambar galeri produk dihapus.'
            );
        });
    }

    private function syncPrimaryToProduct(Product $product): void
    {
        $primary = $product->images()
            ->reorder()
            ->orderByDesc('is_primary')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->first();

        $product->update([
            'image' => $primary?->image,
        ]);
    }
}
