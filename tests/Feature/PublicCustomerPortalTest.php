<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\LoyaltyPointHistory;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class PublicCustomerPortalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Permission::firstOrCreate([
            'name' => 'customers-access',
            'guard_name' => 'web',
        ]);
    }

    private function makeCustomer(array $overrides = []): Customer
    {
        return Customer::create(array_merge([
            'name' => 'Portal Member',
            'no_telp' => '62812001',
            'address' => 'Jl. Portal',
            'is_loyalty_member' => true,
            'member_code' => 'MEM-PORTAL-1',
            'loyalty_tier' => 'gold',
            'loyalty_points' => 25,
            'loyalty_total_spent' => 150000,
            'loyalty_transaction_count' => 2,
            'loyalty_member_since' => now()->subMonth(),
        ], $overrides));
    }

    private function makeTransaction(Customer $customer, string $invoice = 'INV-PORTAL-1'): Transaction
    {
        $outlet = Outlet::create(['code' => 'OUTP', 'name' => 'Portal Outlet']);
        $warehouse = Warehouse::create([
            'code' => 'WH-OUTP',
            'name' => 'Portal Warehouse',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
            'outlet_id' => $outlet->id,
        ]);

        return Transaction::create([
            'cashier_id' => User::factory()->create()->id,
            'warehouse_id' => $warehouse->id,
            'customer_id' => $customer->id,
            'invoice' => $invoice,
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 50000,
            'total' => 50000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'order_type' => 'in_store',
        ]);
    }

    public function test_portal_shows_vouchers_points_and_orders(): void
    {
        $customer = $this->makeCustomer();

        CustomerVoucher::create([
            'customer_id' => $customer->id,
            'code' => 'VCR-1',
            'name' => 'Diskon Pembuka',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 10000,
            'minimum_order' => 50000,
            'is_active' => true,
            'is_used' => false,
        ]);

        LoyaltyPointHistory::create([
            'customer_id' => $customer->id,
            'type' => LoyaltyPointHistory::TYPE_EARN,
            'points_delta' => 25,
            'balance_after' => 25,
            'amount_delta' => 150000,
            'reference' => 'INV-PORTAL-1',
            'notes' => 'Poin transaksi',
        ]);

        $transaction = $this->makeTransaction($customer);

        $this->get(route('portal.customer', ['token' => $customer->portal_token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/CustomerPortal')
                ->where('customer.name', 'Portal Member')
                ->where('customer.member_code', 'MEM-PORTAL-1')
                ->where('customer.loyalty_points', 25)
                ->count('vouchers', 1)
                ->where('vouchers.0.code', 'VCR-1')
                ->where('vouchers.0.status', 'active')
                ->count('pointHistories', 1)
                ->where('pointHistories.0.points_delta', 25)
                ->count('orders', 1)
                ->where('orders.0.invoice', 'INV-PORTAL-1')
                ->where('orders.0.access_token', $transaction->access_token)
                ->where('orders.0.payment_status', 'paid'));
    }

    public function test_portal_only_shows_own_customer_data(): void
    {
        $customer = $this->makeCustomer();
        $other = $this->makeCustomer(['name' => 'Other Customer', 'no_telp' => '62812002', 'member_code' => 'MEM-PORTAL-2']);
        $this->makeTransaction($other, 'INV-OTHER-1');

        $this->get(route('portal.customer', ['token' => $customer->portal_token]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/CustomerPortal')
                ->where('customer.name', 'Portal Member')
                ->count('orders', 0));
    }

    public function test_portal_rejects_unknown_token_with_404(): void
    {
        $this->get(route('portal.customer', ['token' => 'unknown-token']))
            ->assertNotFound();
    }

    public function test_customer_detail_passes_portal_url_and_backfills_missing_token(): void
    {
        $user = User::factory()->create();
        $user->givePermissionTo('customers-access');

        $customer = $this->makeCustomer();
        DB::table('customers')->where('id', $customer->id)->update(['portal_token' => null]);
        $customer->refresh();

        $response = $this->actingAs($user)->get(route('customers.show', $customer));

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Dashboard/Customers/Show')
            ->missing('customer.portal_token'));

        $customer->refresh();
        $this->assertNotEmpty($customer->portal_token);

        $response->assertInertia(fn (Assert $page) => $page
            ->where('portalUrl', route('portal.customer', ['token' => $customer->portal_token])));
    }

    public function test_member_detail_passes_portal_url(): void
    {
        $user = User::factory()->create();
        $user->givePermissionTo('customers-access');

        $member = $this->makeCustomer();

        $this->actingAs($user)
            ->get(route('members.show', $member))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Members/Show')
                ->where('portalUrl', route('portal.customer', ['token' => $member->portal_token])));
    }
}
