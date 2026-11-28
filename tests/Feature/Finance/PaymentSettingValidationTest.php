<?php

namespace Tests\Feature\Finance;

use App\Models\PaymentSetting;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentSettingValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
    }

    private function apiAsAdmin(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])->assertOk();
    }

    public function test_web_payment_setting_requires_default_gateway(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.payments.update'), [])
            ->assertSessionHasErrors('default_gateway');
    }

    public function test_web_payment_setting_rejects_unknown_gateway(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.payments.update'), [
                'default_gateway' => 'paypal',
            ])
            ->assertSessionHasErrors('default_gateway');
    }

    public function test_web_payment_setting_requires_midtrans_keys_when_enabled(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.payments.update'), [
                'default_gateway' => 'midtrans',
                'midtrans_enabled' => true,
                'midtrans_server_key' => null,
                'midtrans_client_key' => null,
                'xendit_enabled' => false,
                'xendit_secret_key' => null,
                'xendit_public_key' => null,
                'xendit_callback_token' => null,
            ])
            ->assertSessionHasErrors('midtrans_server_key');
    }

    public function test_web_payment_setting_requires_xendit_secret_when_enabled(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.payments.update'), [
                'default_gateway' => 'xendit',
                'midtrans_enabled' => false,
                'midtrans_server_key' => null,
                'midtrans_client_key' => null,
                'xendit_enabled' => true,
                'xendit_secret_key' => null,
                'xendit_public_key' => null,
                'xendit_callback_token' => null,
            ])
            ->assertSessionHasErrors('xendit_secret_key');
    }

    public function test_web_payment_setting_default_gateway_must_be_active(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.payments.update'), [
                'default_gateway' => 'midtrans',
                'midtrans_enabled' => false,
                'midtrans_server_key' => null,
                'midtrans_client_key' => null,
                'xendit_enabled' => false,
                'xendit_secret_key' => null,
                'xendit_public_key' => null,
                'xendit_callback_token' => null,
            ])
            ->assertSessionHasErrors('default_gateway');
    }

    public function test_api_payment_setting_requires_default_gateway(): void
    {
        $this->apiAsAdmin();

        $this->putJson('/api/v1/settings/payments', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('default_gateway');
    }

    public function test_api_payment_setting_rejects_unknown_gateway(): void
    {
        $this->apiAsAdmin();

        $this->putJson('/api/v1/settings/payments', [
            'default_gateway' => 'paypal',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('default_gateway');
    }

    public function test_api_payment_setting_requires_midtrans_keys_when_enabled(): void
    {
        $this->apiAsAdmin();

        $this->putJson('/api/v1/settings/payments', [
            'default_gateway' => 'midtrans',
            'midtrans_enabled' => true,
            'xendit_enabled' => false,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('midtrans_server_key');
    }

    public function test_api_payment_setting_requires_xendit_secret_when_enabled(): void
    {
        $this->apiAsAdmin();

        $this->putJson('/api/v1/settings/payments', [
            'default_gateway' => 'xendit',
            'midtrans_enabled' => false,
            'xendit_enabled' => true,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('xendit_secret_key');
    }

    public function test_api_payment_setting_does_not_echo_submitted_secret_on_error(): void
    {
        $this->apiAsAdmin();

        $response = $this->putJson('/api/v1/settings/payments', [
            'default_gateway' => 'midtrans',
            'midtrans_enabled' => true,
            'midtrans_server_key' => 'super-secret-server-key',
            'midtrans_client_key' => '',
            'xendit_enabled' => false,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('midtrans_server_key')
            ->assertDontSee('super-secret-server-key', false);
    }

    public function test_api_payment_setting_keeps_encrypted_cast_for_secrets(): void
    {
        $this->apiAsAdmin();

        $this->putJson('/api/v1/settings/payments', [
            'default_gateway' => 'midtrans',
            'midtrans_enabled' => true,
            'midtrans_server_key' => 'server-secret-value',
            'midtrans_client_key' => 'client-key-value',
            'midtrans_production' => false,
            'xendit_enabled' => false,
        ])
            ->assertOk()
            ->assertDontSee('server-secret-value', false);

        $setting = PaymentSetting::firstOrFail();
        $raw = DB::table('payment_settings')->where('id', $setting->id)->value('midtrans_server_key');

        $this->assertSame('server-secret-value', $setting->midtrans_server_key);
        $this->assertNotSame('server-secret-value', $raw);
    }
}
