<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class DineValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private DineArea $area;

    private DiningTable $table;

    private DineSession $session;

    private DineBill $bill;

    private DineOrderItem $item;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $category = Category::create([
            'name' => 'Kategori Validasi Dine',
            'image' => 'categories/validasi-dine.jpg',
            'description' => 'Kategori validasi dine',
        ]);

        $product = Product::create([
            'title' => 'Produk Validasi Dine',
            'sku' => 'SKU-DINE-VALIDASI',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/validasi-dine.jpg',
            'barcode' => 'BC-DINE-VALIDASI',
            'description' => 'Produk validasi dine',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $product->warehouses()->attach($warehouse->id, ['stock' => 10]);

        $this->area = DineArea::create(['name' => 'Indoor Validasi', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $this->area->id,
            'name' => 'Meja Validasi',
            'is_active' => true,
            'capacity' => 4,
            'sort_order' => 0,
        ]);

        $this->session = app(DineSessionService::class)->open($this->table, 2, null, $this->admin->id);

        $this->bill = DineBill::create([
            'dine_session_id' => $this->session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);

        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $this->session->id,
            'access_token' => 'validasi-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_STAFF,
            'subtotal' => 10000,
        ]);

        $this->item = $order->items()->create([
            'dine_bill_id' => $this->bill->id,
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 10000,
            'unit_cost' => 5000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);
    }

    public function test_open_session_validates_guest_count_and_notes(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-sessions.store', $this->table), [
                'guest_count' => 0,
                'notes' => str_repeat('n', 501),
            ])
            ->assertSessionHasErrors(['guest_count', 'notes']);
    }

    public function test_move_session_requires_existing_target_table(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-sessions.move', $this->session), [])
            ->assertSessionHasErrors('dine_table_id');

        $this->actingAs($this->admin)
            ->post(route('dine-sessions.move', $this->session), ['dine_table_id' => 999999])
            ->assertSessionHasErrors('dine_table_id');
    }

    public function test_merge_session_requires_existing_target_session(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-sessions.merge', $this->session), [])
            ->assertSessionHasErrors('target_session_id');

        $this->actingAs($this->admin)
            ->post(route('dine-sessions.merge', $this->session), ['target_session_id' => 999999])
            ->assertSessionHasErrors('target_session_id');
    }

    public function test_void_item_requires_reason(): void
    {
        $this->actingAs($this->admin)
            ->delete(route('dine-bills.void-item', [$this->bill, $this->item]), [])
            ->assertSessionHasErrors('reason');

        $this->actingAs($this->admin)
            ->delete(route('dine-bills.void-item', [$this->bill, $this->item]), [
                'reason' => str_repeat('r', 256),
            ])
            ->assertSessionHasErrors('reason');
    }

    public function test_split_bill_requires_item_ids(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-bills.split', $this->bill), [])
            ->assertSessionHasErrors('item_ids');

        $this->actingAs($this->admin)
            ->post(route('dine-bills.split', $this->bill), ['item_ids' => ['invalid']])
            ->assertSessionHasErrors('item_ids.0');
    }

    public function test_settle_bill_validates_payment_fields(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-bills.settle', $this->bill), [
                'customer_id' => 999999,
                'customer_voucher_id' => 999999,
                'discount' => -1,
                'redeem_points' => -1,
                'pay_later' => 'maybe',
                'due_date' => 'not-a-date',
                'cash' => -1,
                'payment_gateway' => str_repeat('g', 31),
                'bank_account_id' => 999999,
                'tenders' => 'not-an-array',
                'note' => str_repeat('n', 501),
            ])
            ->assertSessionHasErrors([
                'customer_id',
                'customer_voucher_id',
                'discount',
                'redeem_points',
                'pay_later',
                'due_date',
                'cash',
                'payment_gateway',
                'bank_account_id',
                'tenders',
                'note',
            ]);
    }

    public function test_dine_table_store_and_update_validate_floor_plan_fields(): void
    {
        $payload = [
            'dine_area_id' => 999999,
            'name' => '',
            'capacity' => -1,
            'pos_x' => 25,
            'pos_y' => 15,
            'shape' => 'triangle',
            'sort_order' => -1,
            'is_active' => 'maybe',
        ];

        $errors = ['dine_area_id', 'name', 'capacity', 'pos_x', 'pos_y', 'shape', 'sort_order', 'is_active'];

        $this->actingAs($this->admin)
            ->post(route('dine-tables.store'), $payload)
            ->assertSessionHasErrors($errors);

        $this->actingAs($this->admin)
            ->patch(route('dine-tables.update', $this->table), $payload)
            ->assertSessionHasErrors($errors);
    }

    public function test_dine_area_store_and_update_validate_fields(): void
    {
        $payload = [
            'name' => '',
            'sort_order' => -1,
            'is_active' => 'maybe',
        ];

        $errors = ['name', 'sort_order', 'is_active'];

        $this->actingAs($this->admin)
            ->post(route('dine-areas.store'), $payload)
            ->assertSessionHasErrors($errors);

        $this->actingAs($this->admin)
            ->put(route('dine-areas.update', $this->area), $payload)
            ->assertSessionHasErrors($errors);
    }

    public function test_dine_table_and_area_api_validation_returns_422(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $tablePayload = [
            'dine_area_id' => 999999,
            'name' => '',
            'capacity' => -1,
            'pos_x' => 25,
            'pos_y' => 15,
            'shape' => 'triangle',
            'sort_order' => -1,
            'is_active' => 'maybe',
        ];

        $tableErrors = ['dine_area_id', 'name', 'capacity', 'pos_x', 'pos_y', 'shape', 'sort_order', 'is_active'];

        $this->postJson('/api/v1/dine-tables', $tablePayload)
            ->assertStatus(422)
            ->assertJsonValidationErrors($tableErrors);

        $this->patchJson('/api/v1/dine-tables/'.$this->table->id, $tablePayload)
            ->assertStatus(422)
            ->assertJsonValidationErrors($tableErrors);

        $areaPayload = [
            'name' => '',
            'sort_order' => -1,
            'is_active' => 'maybe',
        ];

        $areaErrors = ['name', 'sort_order', 'is_active'];

        $this->postJson('/api/v1/dine-areas', $areaPayload)
            ->assertStatus(422)
            ->assertJsonValidationErrors($areaErrors);

        $this->patchJson('/api/v1/dine-areas/'.$this->area->id, $areaPayload)
            ->assertStatus(422)
            ->assertJsonValidationErrors($areaErrors);
    }

    public function test_dine_table_update_checks_outlet_access_before_validation(): void
    {
        $outletA = Outlet::create(['code' => 'OUT-VAL-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $outletB = Outlet::create(['code' => 'OUT-VAL-B', 'name' => 'Outlet B', 'is_active' => true, 'is_sales_enabled' => true]);

        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->givePermissionTo(Permission::firstOrCreate(['name' => 'dine-tables-update', 'guard_name' => 'web']));
        $user->outlets()->attach($outletA->id);

        $areaB = DineArea::create(['name' => 'Area B', 'outlet_id' => $outletB->id, 'is_active' => true]);
        $tableB = DiningTable::create(['dine_area_id' => $areaB->id, 'name' => 'Meja B', 'is_active' => true]);

        $this->actingAs($user)
            ->patch(route('dine-tables.update', $tableB), [])
            ->assertNotFound();
    }

    public function test_dine_bill_outlet_access_is_checked_before_validation(): void
    {
        $outletA = Outlet::create(['code' => 'OUT-BILL-A', 'name' => 'Outlet Bill A', 'is_active' => true, 'is_sales_enabled' => true]);
        $outletB = Outlet::create(['code' => 'OUT-BILL-B', 'name' => 'Outlet Bill B', 'is_active' => true, 'is_sales_enabled' => true]);

        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->givePermissionTo(Permission::firstOrCreate(['name' => 'dine-bills-process', 'guard_name' => 'web']));
        $user->outlets()->attach($outletA->id);

        $areaB = DineArea::create(['name' => 'Area Bill B', 'outlet_id' => $outletB->id, 'is_active' => true]);
        $tableB = DiningTable::create(['dine_area_id' => $areaB->id, 'name' => 'Meja Bill B', 'is_active' => true]);
        $sessionB = app(DineSessionService::class)->open($tableB, 2, null, $user->id);
        $billB = DineBill::create([
            'dine_session_id' => $sessionB->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);

        $this->actingAs($user)
            ->post(route('dine-bills.split', $billB), [])
            ->assertNotFound();
    }
}
