<?php

namespace Tests\Feature\Transactions;

use App\Models\Category;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TransactionIndexTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
    }

    public function test_index_returns_pos_screen_props(): void
    {
        $this->actingAs($this->admin)
            ->get(route('transactions.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Transactions/Index')
                ->has('carts')
                ->has('carts_total')
                ->has('heldCarts')
                ->has('customers')
                ->has('products')
                ->has('categories')
                ->has('paymentGateways')
                ->has('defaultPaymentGateway')
                ->has('bankAccounts')
                ->has('warehouses')
                ->has('loyaltyTierOptions')
                ->has('dineTables')
                ->has('dineSessions')
            );
    }

    public function test_history_filters_by_invoice(): void
    {
        $this->makeTransaction(['invoice' => 'TRX-MATCH-ONE']);
        $this->makeTransaction(['invoice' => 'TRX-OTHER']);

        $this->actingAs($this->admin)
            ->get(route('transactions.history', ['invoice' => 'MATCH']))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $invoices = collect($page->toArray()['props']['transactions']['data'])->pluck('invoice');

                $this->assertSame(['TRX-MATCH-ONE'], $invoices->all());
                $this->assertSame('MATCH', $page->toArray()['props']['filters']['invoice']);
            });
    }

    public function test_history_filters_by_date_range(): void
    {
        $old = $this->makeTransaction(['invoice' => 'TRX-OLD']);
        $old->created_at = now()->subDays(10);
        $old->save();

        $this->makeTransaction(['invoice' => 'TRX-RECENT']);

        $this->actingAs($this->admin)
            ->get(route('transactions.history', ['start_date' => now()->subDays(5)->toDateString()]))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $invoices = collect($page->toArray()['props']['transactions']['data'])->pluck('invoice');

                $this->assertTrue($invoices->contains('TRX-RECENT'));
                $this->assertFalse($invoices->contains('TRX-OLD'));
            });
    }

    public function test_history_filters_by_warehouse(): void
    {
        $warehouseA = $this->makeWarehouse('WH-A');
        $warehouseB = $this->makeWarehouse('WH-B');

        $this->makeTransaction(['invoice' => 'TRX-A', 'warehouse_id' => $warehouseA->id]);
        $this->makeTransaction(['invoice' => 'TRX-B', 'warehouse_id' => $warehouseB->id]);

        $this->actingAs($this->admin)
            ->get(route('transactions.history', ['warehouse_id' => $warehouseA->id]))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $invoices = collect($page->toArray()['props']['transactions']['data'])->pluck('invoice');

                $this->assertSame(['TRX-A'], $invoices->all());
            });
    }

    public function test_history_paginates_with_per_page_and_query_string(): void
    {
        foreach (range(1, 6) as $index) {
            $this->makeTransaction(['invoice' => 'TRX-PAGE-'.$index]);
        }

        $this->actingAs($this->admin)
            ->get(route('transactions.history', ['invoice' => 'TRX-PAGE', 'per_page' => 5]))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $transactions = $page->toArray()['props']['transactions'];

                $this->assertSame(6, $transactions['total']);
                $this->assertSame(5, $transactions['per_page']);
                $this->assertCount(5, $transactions['data']);
                $this->assertStringContainsString('invoice=TRX-PAGE', $transactions['next_page_url']);
            });
    }

    public function test_history_limits_cashier_to_own_transactions(): void
    {
        $this->makeTransaction([
            'invoice' => 'TRX-ADMIN',
            'cashier_id' => $this->admin->id,
        ]);
        $this->makeTransaction([
            'invoice' => 'TRX-CASHIER',
            'cashier_id' => $this->cashier->id,
        ]);

        $this->actingAs($this->cashier)
            ->get(route('transactions.history'))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $invoices = collect($page->toArray()['props']['transactions']['data'])->pluck('invoice');

                $this->assertSame(['TRX-CASHIER'], $invoices->all());
            });
    }

    public function test_history_marks_sales_return_eligibility(): void
    {
        $product = $this->makeProduct();

        $partial = $this->makeTransaction(['invoice' => 'TRX-PARTIAL']);
        $partialDetail = $partial->details()->create([
            'product_id' => $product->id,
            'qty' => 2,
            'price' => 10000,
        ]);

        $partialReturn = SalesReturn::create([
            'code' => 'SR-'.Str::upper(Str::random(6)),
            'transaction_id' => $partial->id,
            'status' => 'completed',
            'return_type' => 'refund_cash',
        ]);

        SalesReturnItem::create([
            'sales_return_id' => $partialReturn->id,
            'transaction_detail_id' => $partialDetail->id,
            'product_id' => $product->id,
            'qty_sold' => 2,
            'qty_return' => 1,
            'unit_price' => 10000,
            'subtotal' => 10000,
            'return_reason' => 'Rusak',
        ]);

        $full = $this->makeTransaction(['invoice' => 'TRX-FULL']);
        $fullDetail = $full->details()->create([
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 10000,
        ]);

        $fullReturn = SalesReturn::create([
            'code' => 'SR-'.Str::upper(Str::random(6)),
            'transaction_id' => $full->id,
            'status' => 'completed',
            'return_type' => 'refund_cash',
        ]);

        SalesReturnItem::create([
            'sales_return_id' => $fullReturn->id,
            'transaction_detail_id' => $fullDetail->id,
            'product_id' => $product->id,
            'qty_sold' => 1,
            'qty_return' => 1,
            'unit_price' => 10000,
            'subtotal' => 10000,
            'return_reason' => 'Rusak',
        ]);

        $this->actingAs($this->admin)
            ->get(route('transactions.history'))
            ->assertOk()
            ->assertInertia(function (Assert $page) {
                $transactions = collect($page->toArray()['props']['transactions']['data'])
                    ->keyBy('invoice');

                $this->assertTrue($page->toArray()['props']['salesReturnFeatureReady']);
                $this->assertTrue($transactions['TRX-PARTIAL']['can_create_sales_return']);
                $this->assertFalse($transactions['TRX-FULL']['can_create_sales_return']);
            });
    }

    public function test_print_returns_404_for_inaccessible_outlet(): void
    {
        $outletA = Outlet::create([
            'code' => 'OUT-A',
            'name' => 'Outlet A',
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);
        $outletB = Outlet::create([
            'code' => 'OUT-B',
            'name' => 'Outlet B',
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);

        $this->makeWarehouse('WH-OUT-A', $outletA);
        $warehouseB = $this->makeWarehouse('WH-OUT-B', $outletB);

        $transaction = $this->makeTransaction([
            'invoice' => 'TRX-OUT-B',
            'warehouse_id' => $warehouseB->id,
        ]);

        $this->actingAs($this->cashier)
            ->get(route('transactions.print', $transaction->invoice))
            ->assertNotFound();
    }

    public function test_status_returns_payment_status(): void
    {
        $transaction = $this->makeTransaction([
            'invoice' => 'TRX-STATUS',
            'payment_status' => 'pending',
        ]);

        $this->actingAs($this->admin)
            ->get(route('transactions.status', $transaction->invoice))
            ->assertOk()
            ->assertJson(['payment_status' => 'pending']);
    }

    public function test_api_transactions_index_filters_by_invoice(): void
    {
        $this->makeTransaction(['invoice' => 'TRX-API-MATCH']);
        $this->makeTransaction(['invoice' => 'TRX-API-OTHER']);

        Sanctum::actingAs($this->admin, ['*']);

        $this->getJson('/api/v1/transactions?invoice=MATCH')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.invoice', 'TRX-API-MATCH')
            ->assertJsonMissingPath('data.0.can_create_sales_return');
    }

    private function makeTransaction(array $overrides = []): Transaction
    {
        return Transaction::create(array_merge([
            'invoice' => 'INV-'.Str::upper(Str::random(10)),
            'cashier_id' => $this->admin->id,
            'cash' => 10000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 10000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ], $overrides));
    }

    private function makeWarehouse(string $code, ?Outlet $outlet = null): Warehouse
    {
        return Warehouse::create([
            'outlet_id' => $outlet?->id,
            'code' => $code,
            'name' => 'Gudang '.$code,
            'type' => $outlet ? 'branch' : 'main',
            'is_active' => true,
        ]);
    }

    private function makeProduct(): Product
    {
        $category = Category::create([
            'name' => 'Kategori '.Str::upper(Str::random(5)),
            'description' => '',
            'image' => '',
        ]);

        return Product::create([
            'category_id' => $category->id,
            'image' => 'product.png',
            'barcode' => 'BRCD-'.Str::upper(Str::random(8)),
            'sku' => 'SKU-'.Str::upper(Str::random(8)),
            'title' => 'Produk Uji',
            'description' => 'Deskripsi produk uji.',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }
}
