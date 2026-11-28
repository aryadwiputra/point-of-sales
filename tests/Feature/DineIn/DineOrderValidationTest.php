<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineOrderValidationTest extends TestCase
{
    use RefreshDatabase;

    private DiningTable $table;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $category = Category::create([
            'name' => 'Kategori Validasi Dine',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori validasi dine',
        ]);

        $this->product = Product::create([
            'title' => 'Produk Validasi Dine',
            'sku' => 'SKU-DINE-VALID',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-DINE-VALID',
            'description' => 'Deskripsi produk validasi dine',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $this->product->warehouses()->attach($warehouse->id, ['stock' => 10]);

        $this->table = DiningTable::create([
            'name' => 'Meja Validasi',
            'is_active' => true,
            'capacity' => 4,
            'sort_order' => 0,
        ]);
    }

    public function test_store_unknown_table_token_returns_not_found_before_validation(): void
    {
        $this->post(route('dine-order.store', 'missing-token'), [])
            ->assertNotFound();
    }

    public function test_store_requires_items_and_payment_option(): void
    {
        $this->post(route('dine-order.store', $this->table->token), [])
            ->assertSessionHasErrors(['items', 'payment_option']);
    }

    public function test_store_rejects_empty_items_and_invalid_qty(): void
    {
        $this->post(route('dine-order.store', $this->table->token), [
            'items' => [],
            'payment_option' => 'pay_at_counter',
        ])->assertSessionHasErrors('items');

        $this->post(route('dine-order.store', $this->table->token), [
            'items' => [
                ['product_id' => $this->product->id, 'qty' => 0],
            ],
            'payment_option' => 'pay_at_counter',
        ])->assertSessionHasErrors('items.0.qty');
    }

    public function test_store_rejects_unknown_product(): void
    {
        $this->post(route('dine-order.store', $this->table->token), [
            'items' => [
                ['product_id' => 999999, 'qty' => 1],
            ],
            'payment_option' => 'pay_at_counter',
        ])->assertSessionHasErrors('items.0.product_id');
    }
}
