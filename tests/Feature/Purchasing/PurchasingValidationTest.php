<?php

namespace Tests\Feature\Purchasing;

use App\Models\Category;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PurchasingValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Warehouse $warehouse;

    private Product $product;

    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);

        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $category = Category::create([
            'name' => 'Kategori Validasi Purchasing',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test validasi purchasing',
        ]);

        $this->product = Product::create([
            'title' => 'Produk Validasi Purchasing',
            'sku' => 'SKU-VP-01',
            'barcode' => 'BC-VP-01',
            'image' => 'products/test.jpg',
            'description' => 'Deskripsi produk validasi purchasing',
            'category_id' => $category->id,
            'buy_price' => 10000,
            'sell_price' => 15000,
            'stock' => 50,
            'tax_rate' => 0,
        ]);

        $this->supplier = Supplier::create([
            'name' => 'Supplier Validasi',
            'phone' => '081234567890',
            'email' => 'supplier-validasi@test.com',
        ]);
    }

    private function orderedPurchaseOrder(): PurchaseOrder
    {
        $order = PurchaseOrder::create([
            'supplier_id' => $this->supplier->id,
            'warehouse_id' => $this->warehouse->id,
            'document_number' => 'PO-VALID-'.uniqid(),
            'status' => 'ordered',
            'created_by' => $this->admin->id,
        ]);

        $order->items()->create([
            'product_id' => $this->product->id,
            'qty_ordered' => 10,
            'qty_received' => 0,
            'unit_price' => 5000,
        ]);

        return $order->fresh();
    }

    public function test_web_purchase_order_store_requires_items(): void
    {
        $this->post(route('purchase-orders.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items']);
    }

    public function test_web_purchase_order_store_rejects_invalid_item_values(): void
    {
        $this->post(route('purchase-orders.store'), [
            'items' => [[
                'product_id' => 999999,
                'qty_ordered' => 0,
                'unit_price' => -1,
            ]],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items.0.product_id', 'items.0.qty_ordered', 'items.0.unit_price']);
    }

    public function test_api_purchase_order_store_requires_items(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.purchase-orders.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items']);
    }

    public function test_api_purchase_order_store_rejects_invalid_item_values(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.purchase-orders.store'), [
            'items' => [[
                'product_id' => 999999,
                'qty_ordered' => 0,
                'unit_price' => -1,
            ]],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id', 'items.0.qty_ordered', 'items.0.unit_price']);
    }

    public function test_web_goods_receiving_store_requires_purchase_order_and_items(): void
    {
        $this->post(route('goods-receivings.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['purchase_order_id', 'items']);
    }

    public function test_web_goods_receiving_store_rejects_invalid_item_values(): void
    {
        $order = $this->orderedPurchaseOrder();

        $this->post(route('goods-receivings.store'), [
            'purchase_order_id' => $order->id,
            'items' => [[
                'purchase_order_item_id' => 999999,
                'qty_received' => 0,
            ]],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items.0.purchase_order_item_id', 'items.0.qty_received']);
    }

    public function test_api_goods_receiving_store_requires_purchase_order_and_items(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.goods-receivings.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['purchase_order_id', 'items']);
    }

    public function test_api_goods_receiving_store_rejects_invalid_item_values(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $order = $this->orderedPurchaseOrder();

        $this->postJson(route('api.goods-receivings.store'), [
            'purchase_order_id' => $order->id,
            'items' => [[
                'purchase_order_item_id' => 999999,
                'qty_received' => 0,
            ]],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.purchase_order_item_id', 'items.0.qty_received']);
    }

    public function test_web_supplier_return_store_requires_items(): void
    {
        $this->post(route('supplier-returns.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items']);
    }

    public function test_web_supplier_return_store_rejects_invalid_item_values(): void
    {
        $this->post(route('supplier-returns.store'), [
            'items' => [[
                'product_id' => 999999,
                'qty_returned' => 0,
                'unit_price' => -1,
            ]],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['items.0.product_id', 'items.0.qty_returned', 'items.0.unit_price']);
    }

    public function test_api_supplier_return_store_requires_items(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.supplier-returns.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items']);
    }

    public function test_api_supplier_return_store_rejects_invalid_item_values(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.supplier-returns.store'), [
            'items' => [[
                'product_id' => 999999,
                'qty_returned' => 0,
                'unit_price' => -1,
            ]],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id', 'items.0.qty_returned', 'items.0.unit_price']);
    }
}
