<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class ProductVariantWarehouse extends Pivot
{
    public $incrementing = true;

    protected $table = 'product_variant_warehouse';

    protected function casts(): array
    {
        return [
            'stock' => 'integer',
        ];
    }
}
