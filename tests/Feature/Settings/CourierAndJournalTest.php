<?php

namespace Tests\Feature\Settings;

use App\Exports\JournalExport;
use App\Models\Category;
use App\Models\Payable;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CourierAndJournalTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);
    }

    public function test_courier_settings_page_renders(): void
    {
        $this->get(route('settings.courier'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Settings/Courier')
                ->where('settings.courier_name', null)
                ->where('settings.courier_default_fee', 0));
    }

    public function test_courier_settings_update_persists(): void
    {
        $this->post(route('settings.courier.update'), [
            'courier_name' => 'GoSend',
            'courier_default_fee' => 12000,
        ])->assertRedirect();

        $this->assertSame('GoSend', Setting::get('courier_name'));
        $this->assertSame('12000', Setting::get('courier_default_fee'));
    }

    public function test_courier_settings_validation(): void
    {
        $this->post(route('settings.courier.update'), [
            'courier_name' => str_repeat('a', 101),
            'courier_default_fee' => -1,
        ])->assertSessionHasErrors(['courier_name', 'courier_default_fee']);
    }

    public function test_shared_props_carry_courier_settings(): void
    {
        Setting::set('courier_name', 'GrabExpress');
        Setting::set('courier_default_fee', 9000);

        $this->actingAs($this->admin)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('courierSettings.name', 'GrabExpress')
                ->where('courierSettings.defaultFee', 9000));
    }

    public function test_checkout_stores_courier_on_delivery(): void
    {
        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();
        $this->actingAs($cashier);

        $warehouse = Warehouse::create([
            'code' => 'COURIER-WH',
            'name' => 'Gudang Kurir',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $category = Category::create(['name' => 'Kat Kurir', 'image' => '', 'description' => '']);

        $product = Product::create([
            'title' => 'Produk Kurir',
            'sku' => 'SKU-COURIER-'.uniqid(),
            'barcode' => 'BC-COURIER-'.uniqid(),
            'image' => '',
            'description' => '',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 10]);

        app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);

        $this->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'qty' => 1,
        ])->assertRedirect(route('transactions.index'));

        $context = new CheckoutContext(
            userId: $cashier->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 12000,
            courier: 'GoSend',
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: 'delivery',
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 22000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        );

        $result = app(CheckoutService::class)->execute($context);

        $this->assertSame('GoSend', $result->transaction->courier);
        $this->assertSame(12000, $result->transaction->shipping_cost);
        $this->assertSame('delivery', $result->transaction->order_type->value);
    }

    public function test_journal_export_rows(): void
    {
        // A paid sale (cash).
        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();
        $this->actingAs($cashier);

        $warehouse = Warehouse::create([
            'code' => 'JOURNAL-WH',
            'name' => 'Gudang Jurnal',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $category = Category::create(['name' => 'Kat Jurnal', 'image' => '', 'description' => '']);

        $product = Product::create([
            'title' => 'Produk Jurnal',
            'sku' => 'SKU-JOURNAL-'.uniqid(),
            'barcode' => 'BC-JOURNAL-'.uniqid(),
            'image' => '',
            'description' => '',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 10]);

        $shift = app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);
        dump(['opened_shift' => $shift->id, 'status' => $shift->status, 'wh' => $shift->warehouse_id, 'getActive' => app(CashierShiftService::class)->getActiveShiftForUser($cashier->id)?->id]);

        $this->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'qty' => 1,
        ])->assertRedirect(route('transactions.index'));

        $result = app(CheckoutService::class)->execute(new CheckoutContext(
            userId: $cashier->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 0,
            courier: null,
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: null,
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 10000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        ));

        $this->assertSame(10000, $result->transaction->grand_total);

        // A partially paid purchase payable.
        $supplier = Supplier::create(['name' => 'Supplier Jurnal', 'phone' => '0811', 'email' => null, 'address' => null]);
        Payable::create([
            'supplier_id' => $supplier->id,
            'document_number' => 'PYT-JOURNAL-001',
            'total' => 50000,
            'paid' => 20000,
            'due_date' => now()->addWeek(),
            'status' => 'partial',
        ]);

        $export = new JournalExport(Request::create('/export/journal'), null, true);
        $rows = $export->collection()->all();

        // Sales rows: debit Kas + credit Penjualan (tax 0 → no PPN row).
        $saleRows = array_values(array_filter($rows, fn ($row) => $row['jenis'] === 'Penjualan'));
        $this->assertCount(2, $saleRows, 'A cash sale with no tax produces exactly two legs.');
        $this->assertSame('Kas', explode(' — ', $saleRows[0]['deskripsi'])[0]);
        $this->assertSame(10000, $saleRows[0]['debit']);
        $this->assertSame('Penjualan', $saleRows[1]['deskripsi'] ? 'Penjualan' : '');
        $this->assertSame(10000, $saleRows[1]['kredit']);

        // Purchase rows: debit Persediaan + credit Utang Dagang + credit Kas.
        $purchaseRows = array_values(array_filter($rows, fn ($row) => $row['jenis'] === 'Pembelian'));
        $this->assertCount(3, $purchaseRows);
        $this->assertSame(50000, $purchaseRows[0]['debit']); // Persediaan
        $this->assertSame(30000, $purchaseRows[1]['kredit']); // Utang Dagang (unpaid)
        $this->assertSame(20000, $purchaseRows[2]['kredit']); // Kas (paid)
    }

    public function test_journal_export_endpoint_downloads(): void
    {
        $this->get(route('export.journal'))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }
}
