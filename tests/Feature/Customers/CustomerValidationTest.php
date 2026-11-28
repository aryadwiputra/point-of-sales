<?php

namespace Tests\Feature\Customers;

use App\Models\Customer;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerValidationTest extends TestCase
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

    private function customer(string $phone): Customer
    {
        return Customer::create([
            'name' => 'Pelanggan Validasi',
            'no_telp' => $phone,
            'address' => 'Jl. Validasi No. 1',
        ]);
    }

    public function test_web_store_requires_key_fields(): void
    {
        $this->post(route('customers.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors([
                'name',
                'no_telp',
                'address',
                'province_id',
                'regency_id',
                'district_id',
                'village_id',
            ]);
    }

    public function test_web_update_requires_key_fields(): void
    {
        $customer = $this->customer('081200000001');

        $this->put(route('customers.update', $customer), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name', 'no_telp', 'address', 'province_id', 'regency_id', 'district_id', 'village_id']);
    }

    public function test_store_ajax_returns_json_validation_errors(): void
    {
        $this->postJson(route('customers.storeAjax'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'no_telp', 'address']);
    }

    public function test_sync_segments_rejects_unknown_segment(): void
    {
        $customer = $this->customer('081200000002');

        $this->put(route('customers.segments.sync', $customer), [
            'segment_ids' => [999999],
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['segment_ids.0']);
    }

    public function test_upgrade_member_rejects_unknown_tier(): void
    {
        $customer = $this->customer('081200000003');

        $this->post(route('customers.upgrade-member', $customer), [
            'loyalty_tier' => 'vip',
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['loyalty_tier']);
    }

    public function test_api_store_requires_name_and_unique_phone(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.customers.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'no_telp']);

        $this->customer('081200000004');

        $this->postJson(route('api.customers.store'), [
            'name' => 'Pelanggan Duplikat',
            'no_telp' => '081200000004',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['no_telp']);
    }

    public function test_api_update_rejects_duplicate_phone(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->customer('081200000005');
        $customer = $this->customer('081200000006');

        $this->putJson(route('api.customers.update', $customer), [
            'no_telp' => '081200000005',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['no_telp']);
    }
}
