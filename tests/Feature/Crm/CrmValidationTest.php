<?php

namespace Tests\Feature\Crm;

use App\Models\Customer;
use App\Models\CustomerCampaign;
use App\Models\CustomerSegment;
use App\Models\CustomerVoucher;
use App\Models\Outlet;
use App\Models\User;
use App\Services\LoyaltyService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class CrmValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Customer $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->customer = Customer::create([
            'name' => 'Customer Validasi CRM',
            'no_telp' => '628100000001',
            'address' => 'Jl. Validasi CRM',
        ]);
    }

    public function test_customer_voucher_store_requires_core_fields(): void
    {
        $this->actingAs($this->admin)
            ->post(route('customer-vouchers.store'), [])
            ->assertSessionHasErrors(['customer_id', 'name', 'discount_type', 'discount_value']);
    }

    public function test_customer_voucher_percentage_uses_secondary_max_validation(): void
    {
        $this->actingAs($this->admin)
            ->post(route('customer-vouchers.store'), [
                'customer_id' => $this->customer->id,
                'name' => 'Voucher Persen Berlebih',
                'discount_type' => CustomerVoucher::TYPE_PERCENTAGE,
                'discount_value' => str_repeat('9', 101),
            ])
            ->assertSessionHasErrors('discount_value');
    }

    public function test_customer_voucher_update_validates_unique_code_and_fields(): void
    {
        CustomerVoucher::create([
            'customer_id' => $this->customer->id,
            'code' => 'VCR-CRM-EXIST',
            'name' => 'Voucher Existing',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 10000,
        ]);

        $voucher = CustomerVoucher::create([
            'customer_id' => $this->customer->id,
            'code' => 'VCR-CRM-EDIT',
            'name' => 'Voucher Edit',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 10000,
        ]);

        $this->actingAs($this->admin)
            ->put(route('customer-vouchers.update', $voucher), [
                'customer_id' => $this->customer->id,
                'code' => 'VCR-CRM-EXIST',
                'name' => '',
                'discount_type' => 'unknown',
                'discount_value' => 0,
            ])
            ->assertSessionHasErrors(['code', 'name', 'discount_type', 'discount_value']);
    }

    public function test_customer_voucher_api_validation_returns_422(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson('/api/v1/customer-vouchers', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'name', 'discount_type', 'discount_value']);

        $voucher = CustomerVoucher::create([
            'customer_id' => $this->customer->id,
            'code' => 'VCR-CRM-API',
            'name' => 'Voucher API',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 10000,
        ]);

        $this->putJson('/api/v1/customer-vouchers/'.$voucher->id, [
            'customer_id' => $this->customer->id,
            'code' => 'VCR-CRM-API',
            'name' => 'Voucher API',
            'discount_type' => CustomerVoucher::TYPE_PERCENTAGE,
            'discount_value' => str_repeat('9', 101),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('discount_value');
    }

    public function test_customer_segment_store_and_update_validate_fields(): void
    {
        $this->actingAs($this->admin)
            ->post(route('customer-segments.store'), [])
            ->assertSessionHasErrors(['name', 'type']);

        $segment = CustomerSegment::create([
            'name' => 'Segment Validasi',
            'slug' => 'segment-validasi',
            'type' => CustomerSegment::TYPE_MANUAL,
            'is_active' => true,
        ]);

        $this->actingAs($this->admin)
            ->put(route('customer-segments.update', $segment), [
                'name' => '',
                'type' => 'unknown',
            ])
            ->assertSessionHasErrors(['name', 'type']);
    }

    public function test_customer_segment_member_validation_and_manual_guard(): void
    {
        $manual = CustomerSegment::create([
            'name' => 'Segment Manual Validasi',
            'slug' => 'segment-manual-validasi',
            'type' => CustomerSegment::TYPE_MANUAL,
            'is_active' => true,
        ]);

        $this->actingAs($this->admin)
            ->post(route('customer-segments.members.store', $manual), [])
            ->assertSessionHasErrors('customer_id');

        $auto = CustomerSegment::create([
            'name' => 'Segment Auto Validasi',
            'slug' => 'segment-auto-validasi',
            'type' => CustomerSegment::TYPE_AUTO,
            'is_active' => true,
        ]);

        $this->actingAs($this->admin)
            ->post(route('customer-segments.members.store', $auto), [])
            ->assertStatus(422);
    }

    public function test_customer_segment_api_validation_returns_422(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson('/api/v1/customer-segments', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'type']);

        $segment = CustomerSegment::create([
            'name' => 'Segment API Validasi',
            'slug' => 'segment-api-validasi',
            'type' => CustomerSegment::TYPE_MANUAL,
            'is_active' => true,
        ]);

        $this->postJson('/api/v1/customer-segments/'.$segment->id.'/members', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('customer_id');
    }

    public function test_member_store_and_update_validate_required_fields(): void
    {
        $this->actingAs($this->admin)
            ->post(route('members.store'), [])
            ->assertSessionHasErrors([
                'name',
                'no_telp',
                'address',
                'province_id',
                'regency_id',
                'district_id',
                'village_id',
            ]);

        $member = Customer::create([
            'name' => 'Member Validasi',
            'no_telp' => '628100000002',
            'address' => 'Jl. Member Validasi',
            'is_loyalty_member' => true,
        ]);

        $this->actingAs($this->admin)
            ->put(route('members.update', $member), [
                'name' => '',
                'no_telp' => '',
                'address' => '',
                'loyalty_tier' => 'diamond',
                'province_id' => '',
                'regency_id' => '',
                'district_id' => '',
                'village_id' => '',
            ])
            ->assertSessionHasErrors([
                'name',
                'no_telp',
                'address',
                'loyalty_tier',
                'province_id',
                'regency_id',
                'district_id',
                'village_id',
            ]);
    }

    public function test_member_api_validation_returns_422(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson('/api/v1/members', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'name',
                'no_telp',
                'address',
                'province_id',
                'regency_id',
                'district_id',
                'village_id',
            ]);
    }

    public function test_crm_campaign_store_and_update_validate_fields(): void
    {
        $this->actingAs($this->admin)
            ->post(route('crm-campaigns.store'), [])
            ->assertSessionHasErrors(['name', 'type', 'channel']);

        $campaign = CustomerCampaign::create([
            'name' => 'Campaign Validasi',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'status' => CustomerCampaign::STATUS_DRAFT,
        ]);

        $this->actingAs($this->admin)
            ->put(route('crm-campaigns.update', $campaign), [
                'name' => '',
                'type' => 'unknown',
                'channel' => 'unknown',
            ])
            ->assertSessionHasErrors(['name', 'type', 'channel']);
    }

    public function test_crm_campaign_api_validation_returns_422(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson('/api/v1/crm-campaigns', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'type', 'channel']);

        $campaign = CustomerCampaign::create([
            'name' => 'Campaign API Validasi',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'status' => CustomerCampaign::STATUS_DRAFT,
        ]);

        $this->putJson('/api/v1/crm-campaigns/'.$campaign->id, [
            'name' => '',
            'type' => 'unknown',
            'channel' => 'unknown',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'type', 'channel']);
    }

    public function test_crm_campaign_update_checks_outlet_access_before_validation(): void
    {
        $outletA = Outlet::create(['code' => 'OUT-CRM-A', 'name' => 'Outlet CRM A', 'is_active' => true, 'is_sales_enabled' => true]);
        $outletB = Outlet::create(['code' => 'OUT-CRM-B', 'name' => 'Outlet CRM B', 'is_active' => true, 'is_sales_enabled' => true]);

        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->givePermissionTo(Permission::firstOrCreate(['name' => 'crm-campaigns-update', 'guard_name' => 'web']));
        $user->outlets()->attach($outletA->id);

        $campaign = CustomerCampaign::create([
            'outlet_id' => $outletB->id,
            'name' => 'Campaign Outlet B',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'status' => CustomerCampaign::STATUS_DRAFT,
        ]);

        $this->actingAs($user)
            ->put(route('crm-campaigns.update', $campaign), [])
            ->assertNotFound();
    }

    public function test_member_loyalty_tier_uses_loyalty_service_options(): void
    {
        $tier = array_key_first(app(LoyaltyService::class)->tiers());

        $this->actingAs($this->admin)
            ->post(route('members.store'), [
                'name' => 'Member Tier',
                'no_telp' => '628100000003',
                'address' => 'Jl. Member Tier',
                'loyalty_tier' => $tier,
                'province_id' => '11',
                'regency_id' => '11.01',
                'district_id' => '11.01.01',
                'village_id' => '11.01.01.1001',
            ])
            ->assertSessionDoesntHaveErrors('loyalty_tier');
    }
}
