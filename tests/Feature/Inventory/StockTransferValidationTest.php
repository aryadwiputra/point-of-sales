<?php

namespace Tests\Feature\Inventory;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StockTransferValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Warehouse $source;

    private Warehouse $destination;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);

        $this->source = Warehouse::create([
            'code' => 'GDG-VAL-A',
            'name' => 'Gudang Validasi A',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->destination = Warehouse::create([
            'code' => 'GDG-VAL-B',
            'name' => 'Gudang Validasi B',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $category = Category::create([
            'name' => 'Kategori Validasi Transfer',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test validasi transfer',
        ]);

        $this->product = Product::create([
            'title' => 'Produk Validasi Transfer',
            'sku' => 'SKU-VT-01',
            'barcode' => 'BC-VT-01',
            'image' => 'products/test.jpg',
            'description' => 'Deskripsi produk validasi transfer',
            'category_id' => $category->id,
            'buy_price' => 10000,
            'sell_price' => 15000,
            'stock' => 50,
            'tax_rate' => 0,
        ]);
    }

    public function test_web_store_requires_warehouses_and_items(): void
    {
        $this->post(route('stock-transfers.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['source_warehouse_id', 'destination_warehouse_id', 'items']);
    }

    public function test_web_store_rejects_same_source_and_destination(): void
    {
        $this->post(route('stock-transfers.store'), [
            'source_warehouse_id' => $this->source->id,
            'destination_warehouse_id' => $this->source->id,
            'items' => [
                ['product_id' => $this->product->id, 'qty' => 1],
            ],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['destination_warehouse_id']);
    }

    public function test_web_store_rejects_invalid_item_values(): void
    {
        $this->post(route('stock-transfers.store'), [
            'source_warehouse_id' => $this->source->id,
            'destination_warehouse_id' => $this->destination->id,
            'items' => [
                ['product_id' => 999999, 'qty' => 0],
            ],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items.0.product_id', 'items.0.qty']);
    }

    public function test_api_store_requires_warehouses_and_items(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.stock-transfers.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['source_warehouse_id', 'destination_warehouse_id', 'items']);
    }

    public function test_api_store_rejects_invalid_item_values(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.stock-transfers.store'), [
            'source_warehouse_id' => $this->source->id,
            'destination_warehouse_id' => $this->destination->id,
            'items' => [
                ['product_id' => 999999, 'qty' => 0],
            ],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id', 'items.0.qty']);
    }
}
