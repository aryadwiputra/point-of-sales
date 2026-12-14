<?php

namespace Tests\Feature\Settings;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class SettingsValidationTest extends TestCase
{
    use RefreshDatabase;

    private function userWith(array $permissions): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        foreach ($permissions as $permission) {
            $user->givePermissionTo(Permission::findOrCreate($permission, 'web'));
        }

        return $user;
    }

    private function loyaltyPayload(array $overrides = []): array
    {
        return array_merge([
            'enable_earn' => true,
            'enable_redeem' => true,
            'earn_rate_amount' => 1000,
            'redeem_point_value' => 1,
            'tiers' => [
                'regular' => 0,
                'silver' => 500,
                'gold' => 1000,
                'platinum' => 2000,
            ],
        ], $overrides);
    }

    public function test_web_target_requires_monthly_sales_target(): void
    {
        $user = $this->userWith(['dashboard-access']);

        $this->actingAs($user)
            ->post(route('settings.target.update'), [])
            ->assertSessionHasErrors('monthly_sales_target');
    }

    public function test_web_store_profile_requires_name_and_address(): void
    {
        $user = $this->userWith(['dashboard-access']);

        $this->actingAs($user)
            ->post(route('settings.store.update'), [])
            ->assertSessionHasErrors(['store_name', 'store_address']);
    }

    public function test_web_printer_requires_supported_paper_size(): void
    {
        $user = $this->userWith(['dashboard-access']);

        $this->actingAs($user)
            ->post(route('settings.printer.update'), [
                'printer_paper_size' => '80mm',
                'printer_mode' => 'usb',
            ])
            ->assertSessionHasNoErrors();

        $this->actingAs($user)
            ->post(route('settings.printer.update'), ['printer_paper_size' => 'A4'])
            ->assertSessionHasErrors('printer_paper_size');
    }

    public function test_web_printer_network_mode_requires_host_and_port(): void
    {
        $user = $this->userWith(['dashboard-access']);

        // network without host/port → both required
        $this->actingAs($user)
            ->post(route('settings.printer.update'), [
                'printer_paper_size' => '80mm',
                'printer_mode' => 'network',
            ])
            ->assertSessionHasErrors(['printer_host', 'printer_port']);

        // network with host + valid port → ok, persisted
        $this->actingAs($user)
            ->post(route('settings.printer.update'), [
                'printer_paper_size' => '80mm',
                'printer_mode' => 'network',
                'printer_host' => '192.168.1.50',
                'printer_port' => 9100,
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('network', Setting::where('key', 'printer_mode')->value('value'));
        $this->assertSame('192.168.1.50', Setting::where('key', 'printer_host')->value('value'));
        $this->assertSame('9100', Setting::where('key', 'printer_port')->value('value'));

        // invalid mode rejected
        $this->actingAs($user)
            ->post(route('settings.printer.update'), [
                'printer_paper_size' => '80mm',
                'printer_mode' => 'bluetooth',
            ])
            ->assertSessionHasErrors('printer_mode');
    }

    public function test_web_printer_network_port_range(): void
    {
        $user = $this->userWith(['dashboard-access']);

        $this->actingAs($user)
            ->post(route('settings.printer.update'), [
                'printer_paper_size' => '80mm',
                'printer_mode' => 'network',
                'printer_host' => '10.0.0.5',
                'printer_port' => 70000,
            ])
            ->assertSessionHasErrors('printer_port');
    }

    public function test_web_loyalty_requires_fields_and_ordered_tiers(): void
    {
        $user = $this->userWith(['dashboard-access']);

        $this->actingAs($user)
            ->post(route('settings.loyalty.update'), [])
            ->assertSessionHasErrors(['enable_earn', 'enable_redeem', 'earn_rate_amount', 'redeem_point_value', 'tiers']);

        $this->actingAs($user)
            ->post(route('settings.loyalty.update'), $this->loyaltyPayload([
                'tiers' => ['regular' => 0, 'silver' => 500, 'gold' => 100, 'platinum' => 2000],
            ]))
            ->assertSessionHasErrors('tiers');
    }

    public function test_web_whatsapp_update_validates_service_url_and_test_requires_target(): void
    {
        $user = $this->userWith(['whatsapp-settings-update']);

        $this->actingAs($user)
            ->post(route('settings.whatsapp.update'), ['wa_service_url' => str_repeat('a', 256)])
            ->assertSessionHasErrors('wa_service_url');

        $this->actingAs($user)
            ->post(route('settings.whatsapp.test'), [])
            ->assertSessionHasErrors('target');
    }

    public function test_api_target_requires_monthly_sales_target(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/target', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('monthly_sales_target');
    }

    public function test_api_store_profile_requires_name_and_address(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/store', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['store_name', 'store_address']);
    }

    public function test_api_printer_requires_supported_paper_size(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/printer', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('printer_paper_size');
    }

    public function test_api_printer_network_mode_persists_host_and_port(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/printer', [
            'printer_paper_size' => '80mm',
            'printer_mode' => 'network',
            'printer_host' => '192.168.1.50',
            'printer_port' => 9100,
        ])
            ->assertOk()
            ->assertJsonPath('data.settings.printer_mode', 'network')
            ->assertJsonPath('data.settings.printer_host', '192.168.1.50');

        $this->getJson('/api/v1/settings/printer')
            ->assertOk()
            ->assertJsonPath('data.settings.printer_mode', 'network')
            ->assertJsonPath('data.settings.printer_host', '192.168.1.50')
            ->assertJsonPath('data.settings.printer_port', 9100);
    }

    public function test_api_printer_network_mode_requires_host(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/printer', [
            'printer_paper_size' => '80mm',
            'printer_mode' => 'network',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['printer_host', 'printer_port']);
    }

    public function test_api_loyalty_requires_fields_and_ordered_tiers(): void
    {
        Sanctum::actingAs($this->userWith(['dashboard-access']), ['dashboard-access']);

        $this->postJson('/api/v1/settings/loyalty', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['enable_earn', 'enable_redeem', 'earn_rate_amount', 'redeem_point_value', 'tiers']);

        $this->postJson('/api/v1/settings/loyalty', $this->loyaltyPayload([
            'tiers' => ['regular' => 0, 'silver' => 500, 'gold' => 100, 'platinum' => 2000],
        ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('tiers');
    }

    public function test_api_whatsapp_update_validates_service_url_and_test_requires_target(): void
    {
        Sanctum::actingAs($this->userWith(['whatsapp-settings-update']), ['whatsapp-settings-update']);

        $this->postJson('/api/v1/settings/whatsapp', ['wa_service_url' => str_repeat('a', 256)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('wa_service_url');

        $this->postJson('/api/v1/settings/whatsapp/test', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('target');
    }
}
