<?php

namespace App\Data\Products;

use Illuminate\Http\UploadedFile;

final readonly class ProductVariantData
{
    /**
     * @param  array<string, string>  $options
     */
    public function __construct(
        public int $productId,
        public string $sku,
        public ?string $barcode,
        public array $options,
        public string $optionSignature,
        public int $buyPrice,
        public int $sellPrice,
        public int $stock,
        public ?int $warehouseId,
        public ?UploadedFile $image = null,
    ) {}
}
