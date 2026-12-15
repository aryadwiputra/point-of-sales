<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class ProductVariant extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'sku',
        'barcode',
        'option_signature',
        'options',
        'buy_price',
        'sell_price',
        'stock',
        'image',
        'is_active',
    ];

    protected $casts = [
        'product_id' => 'integer',
        'options' => 'array',
        'buy_price' => 'integer',
        'sell_price' => 'integer',
        'stock' => 'integer',
        'is_active' => 'boolean',
    ];

    protected $appends = ['image_url', 'option_label'];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class, 'product_variant_warehouse')
            ->withPivot('stock')
            ->using(ProductVariantWarehouse::class)
            ->withTimestamps();
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function warehouseStock(?int $warehouseId): int
    {
        if (! $warehouseId) {
            return $this->stock;
        }

        return (int) ($this->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0);
    }

    /**
     * Normalize variant option map and compute a deterministic unique signature.
     *
     * @param  array<string, scalar>  $options
     * @return array{0: array<string, string>, 1: string}
     */
    public static function normalizeOptions(array $options): array
    {
        $normalized = [];
        foreach ($options as $key => $value) {
            $cleanKey = trim((string) $key);
            $cleanVal = trim((string) $value);
            if ($cleanKey !== '' && $cleanVal !== '') {
                $normalized[$cleanKey] = $cleanVal;
            }
        }

        $lowered = [];
        foreach ($normalized as $key => $value) {
            $lowered[mb_strtolower($key)] = mb_strtolower($value);
        }
        ksort($lowered);

        $signature = collect($lowered)
            ->map(fn (string $v, string $k) => $k.':'.$v)
            ->implode('|');

        return [$normalized, $signature];
    }

    protected function optionLabel(): Attribute
    {
        return Attribute::make(
            get: function () {
                $opts = $this->options ?? [];
                if (! is_array($opts) || $opts === []) {
                    return $this->sku;
                }

                return collect($opts)
                    ->map(fn ($v, $k) => "{$k}: {$v}")
                    ->implode(' / ');
            }
        );
    }

    protected function imageUrl(): Attribute
    {
        return Attribute::make(
            get: fn () => $this->image ? asset('/storage/products/'.$this->image) : null,
        );
    }
}
