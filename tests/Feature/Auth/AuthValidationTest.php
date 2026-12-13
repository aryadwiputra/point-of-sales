<?php

namespace Tests\Feature\Auth;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthValidationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Gate `setup.gate` membuka register/forgot/reset hanya setelah instalasi selesai.
        Setting::set('app_setup_completed', true);
    }

    public function test_web_registration_requires_name_email_and_password(): void
    {
        config()->set('security.auth.public_registration', true);

        $this->post('/register', $this->botGuardPayload())
            ->assertSessionHasErrors(['name', 'email', 'password']);
    }

    public function test_web_forgot_password_requires_email(): void
    {
        $this->post('/forgot-password', $this->botGuardPayload())
            ->assertSessionHasErrors('email');
    }

    public function test_web_reset_password_requires_token_email_and_password(): void
    {
        $this->post('/reset-password', [])
            ->assertSessionHasErrors(['token', 'email', 'password']);
    }

    public function test_web_password_update_requires_current_and_new_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->put(route('password.update'), [])
            ->assertSessionHasErrors(['current_password', 'password']);
    }

    public function test_web_account_deletion_requires_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->delete(route('profile.destroy'), [])
            ->assertSessionHasErrors('password');
    }

    public function test_api_login_requires_email_and_password(): void
    {
        $this->postJson('/api/v1/auth/login', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_api_confirm_password_requires_password(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/v1/auth/confirm-password', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_api_registration_requires_name_email_and_password(): void
    {
        config()->set('security.auth.public_registration', true);

        $this->postJson('/api/v1/auth/register', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }
}
