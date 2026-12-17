<?php

namespace Tests\Feature\AuditLogs;

use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerSegment;
use App\Models\Outlet;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataAuditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    }

    private function admin(): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->assignRole('super-admin');

        return $user;
    }

    public function test_category_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('categories.store'), ['name' => 'Makanan'])->assertRedirect();

        $category = Category::firstOrFail();
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'category.created',
            'module' => 'categories',
            'auditable_id' => $category->id,
            'target_label' => 'Makanan',
        ]);

        $this->actingAs($user)->put(route('categories.update', $category), ['name' => 'Minuman'])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'category.updated',
            'module' => 'categories',
            'auditable_id' => $category->id,
        ]);
        $updated = AuditLog::where('event', 'category.updated')->firstOrFail();
        $this->assertSame('Makanan', $updated->before['name']);
        $this->assertSame('Minuman', $updated->after['name']);

        $this->actingAs($user)->delete(route('categories.destroy', $category))->assertRedirect();
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'category.deleted',
            'module' => 'categories',
            'auditable_id' => $category->id,
        ]);
    }

    public function test_supplier_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('suppliers.store'), ['name' => 'PT Supplier'])->assertRedirect();

        $supplier = Supplier::firstOrFail();
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'supplier.created',
            'module' => 'suppliers',
            'auditable_id' => $supplier->id,
        ]);

        $this->actingAs($user)->put(route('suppliers.update', $supplier), ['name' => 'PT Supplier Baru'])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'supplier.updated', 'auditable_id' => $supplier->id]);

        $this->actingAs($user)->delete(route('suppliers.destroy', $supplier))->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'supplier.deleted', 'auditable_id' => $supplier->id]);
    }

    public function test_unit_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('settings.units.store'), [
            'code' => 'STK', 'name' => 'Stock', 'symbol' => 'stk',
        ])->assertRedirect();

        $unit = Unit::where('code', 'STK')->firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'unit.created', 'auditable_id' => $unit->id]);

        $this->actingAs($user)->put(route('settings.units.update', $unit), [
            'code' => 'STK', 'name' => 'Stock', 'symbol' => 'sk',
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'unit.updated', 'auditable_id' => $unit->id]);

        $this->actingAs($user)->delete(route('settings.units.destroy', $unit))->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'unit.deleted', 'auditable_id' => $unit->id]);
    }

    public function test_customer_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('customers.store'), [
            'name' => 'Budi', 'no_telp' => '08123', 'address' => 'Jl. Test',
        ])->assertRedirect();

        $customer = Customer::firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer.created', 'auditable_id' => $customer->id]);

        $this->actingAs($user)->put(route('customers.update', $customer), [
            'name' => 'Budi Santoso', 'no_telp' => '08123', 'address' => 'Jl. Baru',
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer.updated', 'auditable_id' => $customer->id]);

        $this->actingAs($user)->delete(route('customers.destroy', $customer))->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer.deleted', 'auditable_id' => $customer->id]);
    }

    public function test_outlet_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($user)
            ->post(route('settings.outlets.store'), [
                'code' => 'CAB1',
                'name' => 'Cabang Satu',
                'warehouse_code' => 'CAB1-WH',
                'warehouse_name' => 'Gudang Cabang Satu',
            ])->assertRedirect();

        $outlet = Outlet::where('code', 'CAB1')->firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'outlet.created', 'auditable_id' => $outlet->id]);

        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($user)
            ->put(route('settings.outlets.update', $outlet), [
                'code' => 'CAB1',
                'name' => 'Cabang Satu Utama',
                'is_active' => true,
                'is_sales_enabled' => true,
            ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'outlet.updated', 'auditable_id' => $outlet->id]);

        // Outlet tanpa histori operasional bisa dihapus; PUSAT tidak.
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($user)
            ->delete(route('settings.outlets.destroy', $outlet))
            ->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'outlet.deleted', 'auditable_id' => $outlet->id]);
    }

    public function test_warehouse_crud_records_audit_entries(): void
    {
        $user = $this->admin();
        $outlet = Outlet::create(['code' => 'CAB2', 'name' => 'Cabang Dua', 'is_active' => true, 'is_sales_enabled' => true]);
        $user->outlets()->attach($outlet->id);

        $this->actingAs($user)->post(route('settings.warehouses.store'), [
            'code' => 'WH-2',
            'name' => 'Gudang Dua',
            'type' => 'branch',
        ])->assertRedirect();

        $warehouse = Warehouse::where('code', 'WH-2')->firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'warehouse.created', 'auditable_id' => $warehouse->id]);

        $this->actingAs($user)->put(route('settings.warehouses.update', $warehouse), [
            'code' => 'WH-2',
            'name' => 'Gudang Dua Updated',
            'type' => 'branch',
            'is_active' => true,
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'warehouse.updated', 'auditable_id' => $warehouse->id]);
    }

    public function test_member_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('members.store'), [
            'name' => 'Member Satu',
            'no_telp' => '08199',
            'address' => 'Jl. Member',
            'loyalty_tier' => 'regular',
            'province_id' => 'JABAR',
            'regency_id' => 'JBR',
            'district_id' => 'BDG',
            'village_id' => 'BDG1',
        ])->assertRedirect();

        $member = Customer::where('no_telp', '08199')->firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'member.created', 'auditable_id' => $member->id]);

        $this->actingAs($user)->put(route('members.update', $member), [
            'name' => 'Member Satu Baru',
            'no_telp' => '08199',
            'address' => 'Jl. Member',
            'loyalty_tier' => 'silver',
            'province_id' => 'JABAR',
            'regency_id' => 'JBR',
            'district_id' => 'BDG',
            'village_id' => 'BDG1',
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'member.updated', 'auditable_id' => $member->id]);
    }

    public function test_modifier_group_and_option_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('modifiers.groups.store'), [
            'name' => 'Topping',
            'selection_type' => 'single',
        ])->assertRedirect();

        $group = AuditLog::where('event', 'modifier_group.created')->firstOrFail();
        $this->assertSame('Topping', $group->target_label);
        $this->assertDatabaseHas('modifier_groups', ['name' => 'Topping']);

        $this->actingAs($user)->post(route('modifiers.options.store'), [
            'modifier_group_id' => 1,
            'name' => 'Extra Cheese',
            'price_delta' => 5000,
            'cost' => 2000,
        ])->assertRedirect();

        $this->assertDatabaseHas('audit_logs', ['event' => 'modifier_option.created', 'target_label' => 'Extra Cheese']);

        $this->actingAs($user)->patch(route('modifiers.options.update', 1), [
            'modifier_group_id' => 1,
            'name' => 'Extra Cheese',
            'price_delta' => 6000,
            'cost' => 2500,
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'modifier_option.updated', 'target_label' => 'Extra Cheese']);
    }

    public function test_customer_segment_crud_records_audit_entries(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('customer-segments.store'), [
            'name' => 'VIP',
            'type' => 'manual',
        ])->assertRedirect();

        $segment = CustomerSegment::where('name', 'VIP')->firstOrFail();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer_segment.created', 'auditable_id' => $segment->id]);

        $this->actingAs($user)->put(route('customer-segments.update', $segment), [
            'name' => 'VIP Plus',
            'type' => 'manual',
        ])->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer_segment.updated', 'auditable_id' => $segment->id]);

        $this->actingAs($user)->delete(route('customer-segments.destroy', $segment))->assertRedirect();
        $this->assertDatabaseHas('audit_logs', ['event' => 'customer_segment.deleted', 'auditable_id' => $segment->id]);
    }

    public function test_failed_validation_leaves_no_audit_entry(): void
    {
        $user = $this->admin();

        $this->actingAs($user)->post(route('suppliers.store'), ['name' => ''])->assertInvalid(['name']);

        $this->assertDatabaseCount('audit_logs', 0);
    }
}
