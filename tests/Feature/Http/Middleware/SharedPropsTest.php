<?php

namespace Tests\Feature\Http\Middleware;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineOrder;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class SharedPropsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            'discounts-approve',
            'dine-orders-access',
        ] as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }
    }

    private function makeOutletWithWarehouse(string $code): array
    {
        $outlet = Outlet::create([
            'code' => $code,
            'name' => 'Outlet '.$code,
        ]);

        $warehouse = Warehouse::create([
            'code' => 'WH-'.$code,
            'name' => 'Gudang '.$code,
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
            'outlet_id' => $outlet->id,
        ]);

        return [$outlet, $warehouse];
    }

    private function makeUserForOutlet(Outlet $outlet, array $permissions = []): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->outlets()->attach($outlet->id, ['is_default' => true]);

        foreach ($permissions as $permission) {
            $user->givePermissionTo($permission);
        }

        return $user;
    }

    private function sharedProps($response): array
    {
        return json_decode(json_encode($response->viewData('page')), true)['props'];
    }

    public function test_authenticated_shared_props_keep_top_level_keys(): void
    {
        [$outlet] = $this->makeOutletWithWarehouse('KEY');
        $user = $this->makeUserForOutlet($outlet);

        $response = $this->actingAs($user)->get('/dashboard/access');
        $response->assertOk();

        $props = $this->sharedProps($response);

        foreach ([
            'auth',
            'locale',
            'lowStockNotifications',
            'expiringBatchNotifications',
            'receivableNotifications',
            'payableNotifications',
            'payableAgingSummary',
            'receivableAgingSummary',
            'activeCashierShift',
            'storeProfile',
            'printerSettings',
            'pendingApprovalCount',
            'pendingDineOrdersCount',
            'appVersion',
            'security',
        ] as $key) {
            $this->assertArrayHasKey($key, $props, "Missing shared prop: {$key}");
        }

        $this->assertSame($user->id, $props['auth']['user']['id']);
        $this->assertArrayHasKey('permissions', $props['auth']);
        $this->assertArrayHasKey('super', $props['auth']);
        $this->assertArrayHasKey('completedTours', $props['auth']);
        $this->assertArrayHasKey('currentOutlet', $props['auth']);
        $this->assertArrayHasKey('outlets', $props['auth']);
        $this->assertArrayHasKey('outletLocked', $props['auth']);
        $this->assertArrayHasKey('warnings', $props['security']);
        $this->assertArrayHasKey('publicRegistrationEnabled', $props['security']);
        $this->assertArrayHasKey('stepUpFreshUntil', $props['security']);
    }

    public function test_guest_shared_props_are_guest_appropriate(): void
    {
        $response = $this->get('/setup');
        $response->assertOk();

        $props = $this->sharedProps($response);

        $this->assertNull($props['auth']['user']);
        $this->assertSame([], $props['auth']['permissions']);
        $this->assertFalse($props['auth']['super']);
        $this->assertSame([], $props['auth']['completedTours']);
        $this->assertNull($props['auth']['currentOutlet']);
        $this->assertSame([], $props['auth']['outlets']);
        $this->assertFalse($props['auth']['outletLocked']);

        $this->assertSame([], $props['lowStockNotifications']);
        $this->assertSame([], $props['expiringBatchNotifications']);
        $this->assertSame([], $props['receivableNotifications']);
        $this->assertSame([], $props['payableNotifications']);
        $this->assertNull($props['payableAgingSummary']);
        $this->assertNull($props['receivableAgingSummary']);
        $this->assertNull($props['activeCashierShift']);
        $this->assertSame(0, $props['pendingApprovalCount']);
        $this->assertSame(0, $props['pendingDineOrdersCount']);
        $this->assertSame('80mm', $props['printerSettings']['paperSize']);
        $this->assertArrayHasKey('name', $props['storeProfile']);
    }

    public function test_low_stock_notifications_reflect_created_data(): void
    {
        [$outlet, $warehouse] = $this->makeOutletWithWarehouse('LOW');

        $category = Category::create(['name' => 'Kat', 'image' => '', 'description' => '']);
        $product = Product::create([
            'title' => 'Produk Menipis',
            'barcode' => 'LOW-1',
            'sku' => 'SKU-LOW-1',
            'image' => '',
            'description' => '',
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 2,
            'category_id' => $category->id,
            'tax_rate' => 0,
            'tax_type' => 'exclusive',
            'min_stock' => 5,
            'max_stock' => 100,
            'is_composite' => false,
        ]);
        $product->warehouses()->attach($warehouse->id, ['stock' => 2]);

        $user = $this->makeUserForOutlet($outlet);

        $response = $this->actingAs($user)->get('/dashboard/access');
        $response->assertOk();

        $props = $this->sharedProps($response);

        $this->assertCount(1, $props['lowStockNotifications']);
        $this->assertSame($product->id, $props['lowStockNotifications'][0]['id']);
        $this->assertSame(2, $props['lowStockNotifications'][0]['stock']);
    }

    public function test_module_counts_reflect_created_data(): void
    {
        [$outletA, $warehouseA] = $this->makeOutletWithWarehouse('MDA');
        [$outletB, $warehouseB] = $this->makeOutletWithWarehouse('MDB');

        $cashier = User::factory()->create();
        foreach ([
            [$warehouseA, 'INV-MDA-1'],
            [$warehouseB, 'INV-MDB-1'],
        ] as [$warehouse, $invoice]) {
            Transaction::create([
                'invoice' => $invoice,
                'cashier_id' => $cashier->id,
                'user_id' => $cashier->id,
                'warehouse_id' => $warehouse->id,
                'payment_method' => 'cash',
                'payment_status' => 'pending',
                'discount_approval_status' => 'pending',
                'grand_total' => 10000,
                'total' => 10000,
                'discount' => 5000,
                'cash' => 0,
                'change' => 0,
                'access_token' => Str::uuid()->toString(),
            ]);
        }

        $areaA = DineArea::create(['outlet_id' => $outletA->id, 'name' => 'Area A']);
        $areaB = DineArea::create(['outlet_id' => $outletB->id, 'name' => 'Area B']);
        $tableA = DiningTable::create(['dine_area_id' => $areaA->id, 'name' => 'T-A1']);
        $tableB = DiningTable::create(['dine_area_id' => $areaB->id, 'name' => 'T-B1']);
        DineOrder::create(['dine_table_id' => $tableA->id, 'status' => 'submitted']);
        DineOrder::create(['dine_table_id' => $tableB->id, 'status' => 'submitted']);

        $user = $this->makeUserForOutlet($outletA, ['discounts-approve', 'dine-orders-access']);

        $response = $this->actingAs($user)->get('/dashboard/access');
        $response->assertOk();

        $props = $this->sharedProps($response);

        $this->assertSame(1, $props['pendingApprovalCount']);
        $this->assertSame(1, $props['pendingDineOrdersCount']);
    }

    public function test_shared_props_query_count_stays_within_budget(): void
    {
        [$outlet] = $this->makeOutletWithWarehouse('QRY');
        $user = $this->makeUserForOutlet($outlet);

        $queries = 0;
        DB::listen(function () use (&$queries) {
            $queries++;
        });

        $this->actingAs($user)->get('/dashboard/access')->assertOk();

        $this->assertLessThanOrEqual(60, $queries, "Shared props executed {$queries} queries");
    }
}
