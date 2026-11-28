<?php

namespace Tests\Feature\Api\Pos;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

abstract class PosApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected User $cashier;

    protected Warehouse $warehouse;

    protected Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
        Sanctum::actingAs($this->cashier, ['*']);

        $category = Category::create([
            'name' => 'Kategori POS',
            'image' => '',
            'description' => '',
        ]);

        $this->warehouse = Warehouse::create([
            'code' => 'POS-TEST',
            'name' => 'Gudang POS',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->product = Product::create([
            'title' => 'Produk POS',
            'barcode' => 'POS-TEST-001',
            'sku' => 'SKU-POS-TEST-001',
            'image' => '',
            'description' => '',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 50,
            'category_id' => $category->id,
            'tax_rate' => 0,
        ]);

        $this->warehouse->products()->attach($this->product->id, ['stock' => 50]);
    }

    protected function openShift(): void
    {
        app(CashierShiftService::class)->openShift(
            cashier: $this->cashier,
            actor: $this->cashier,
            openingCash: 100000,
            notes: null,
            warehouseId: $this->warehouse->id,
        );
    }

    protected function addProductToCart(float $qty = 1): Cart
    {
        $response = $this->postJson('/api/v1/pos/cart', [
            'product_id' => $this->product->id,
            'qty' => $qty,
        ])->assertOk();

        return Cart::findOrFail($response->json('data.id'));
    }
}
