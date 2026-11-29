<?php

namespace Tests\Feature\Pricing;

use App\Models\Category;
use App\Models\Product;
use App\Services\PriceListService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CompositePricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_composite_base_price_does_not_lazy_load_components(): void
    {
        $category = Category::create([
            'name' => 'Komposit',
            'description' => 'Kategori uji komposit',
            'image' => 'categories/composite.png',
        ]);

        $componentA = $this->makeProduct($category->id, 'Komponen A', 4000);
        $componentB = $this->makeProduct($category->id, 'Komponen B', 3000);

        $composite = $this->makeProduct($category->id, 'Paket Komposit', 0, true);
        $composite->components()->attach([
            $componentA->id => ['qty' => 2],
            $componentB->id => ['qty' => 1],
        ]);

        $fresh = Product::findOrFail($composite->id);
        $this->assertFalse($fresh->relationLoaded('components'));

        $price = app(PriceListService::class)->getBasePrice($fresh, null);

        $this->assertSame(11000, $price);
    }

    private function makeProduct(int $categoryId, string $title, int $sellPrice, bool $composite = false): Product
    {
        return Product::create([
            'image' => 'products/test.png',
            'barcode' => 'BR-'.uniqid(),
            'sku' => 'SKU-'.uniqid(),
            'title' => $title,
            'description' => $title,
            'category_id' => $categoryId,
            'buy_price' => 1000,
            'sell_price' => $sellPrice,
            'stock' => 10,
            'tax_rate' => 0,
            'is_composite' => $composite,
        ]);
    }
}
