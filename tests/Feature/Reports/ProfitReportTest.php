<?php

namespace Tests\Feature\Reports;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfitReportTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Outlet $outlet;

    private Warehouse $warehouse;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->user = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->user->markEmailAsVerified();

        $this->outlet = Outlet::create([
            'code' => 'PRF',
            'name' => 'Profit Outlet',
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);

        $this->warehouse = Warehouse::create([
            'outlet_id' => $this->outlet->id,
            'code' => 'PRF-WH',
            'name' => 'Profit Warehouse',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 1,
        ]);
    }

    public function test_profit_report_returns_expected_props(): void
    {
        $response = $this->actingAs($this->user)->get(route('reports.profits.index'));

        $response
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Reports/Profit')
                ->has('transactions.data')
                ->has('summary')
                ->has('summary.profit_total')
                ->has('summary.revenue_total')
                ->has('summary.orders_count')
                ->has('summary.items_sold')
                ->has('summary.average_profit')
                ->has('summary.margin')
                ->has('summary.best_invoice')
                ->has('summary.best_profit')
                ->has('filters')
                ->has('cashiers')
                ->has('customers')
                ->has('warehouses')
            );
    }

    public function test_profit_report_applies_date_and_cashier_filters(): void
    {
        $category = Category::create([
            'name' => 'Profit Category',
            'description' => 'Testing',
            'image' => 'category.png',
        ]);
        $customer = Customer::create([
            'name' => 'Profit Customer',
            'no_telp' => '628180000002',
            'address' => 'Jl. Profit 1',
        ]);
        $cashierA = User::factory()->create(['name' => 'Cashier A']);
        $cashierB = User::factory()->create(['name' => 'Cashier B']);
        $product = $this->createProduct($category, 'Profit Product', 'PRF-001', 10_000, 20_000);

        $this->createTransaction($cashierA, $customer, Carbon::parse('2026-05-01 08:00:00'), $product, 2);
        $this->createTransaction($cashierB, $customer, Carbon::parse('2026-05-02 14:30:00'), $product, 1);

        $response = $this->actingAs($this->user)->get(route('reports.profits.index', [
            'start_date' => '2026-05-02',
            'end_date' => '2026-05-02',
            'cashier_id' => $cashierB->id,
        ]));

        $response->assertInertia(function (Assert $page) use ($cashierB) {
            $props = $page->toArray()['props'];

            $this->assertSame(1, $props['summary']['orders_count']);
            $this->assertSame(20_000, $props['summary']['revenue_total']);
            $this->assertSame(1, $props['summary']['items_sold']);
            $this->assertSame(10_000, $props['summary']['profit_total']);
            $this->assertSame(10_000, $props['summary']['average_profit']);
            $this->assertEquals(50.0, $props['summary']['margin']);
            $this->assertCount(1, $props['transactions']['data']);
            $this->assertEquals($cashierB->id, $props['transactions']['data'][0]['cashier_id']);
            $this->assertSame('2026-05-02', $props['filters']['start_date']);
            $this->assertSame('2026-05-02', $props['filters']['end_date']);
        });
    }

    private function createProduct(Category $category, string $title, string $sku, int $buyPrice, int $sellPrice): Product
    {
        return Product::create([
            'image' => 'product.png',
            'barcode' => $sku,
            'sku' => $sku,
            'title' => $title,
            'description' => $title,
            'buy_price' => $buyPrice,
            'sell_price' => $sellPrice,
            'category_id' => $category->id,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }

    private function createTransaction(User $cashier, Customer $customer, Carbon $createdAt, Product $product, int $qty): Transaction
    {
        $lineTotal = $product->sell_price * $qty;

        $transaction = Transaction::create([
            'cashier_id' => $cashier->id,
            'warehouse_id' => $this->warehouse->id,
            'customer_id' => $customer->id,
            'invoice' => 'TRX-'.strtoupper((string) str()->random(8)),
            'cash' => $lineTotal,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $lineTotal,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);

        $transaction->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ])->saveQuietly();

        $detail = $transaction->details()->create([
            'product_id' => $product->id,
            'qty' => $qty,
            'base_unit_price' => $product->sell_price,
            'unit_price' => $product->sell_price,
            'price' => $lineTotal,
        ]);
        $detail->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ])->saveQuietly();

        $profit = $transaction->profits()->create([
            'total' => $lineTotal - ($product->buy_price * $qty),
        ]);
        $profit->forceFill([
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ])->saveQuietly();

        return $transaction;
    }
}
