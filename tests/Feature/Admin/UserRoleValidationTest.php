<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class UserRoleValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create();
        $this->admin->markEmailAsVerified();
        $this->admin->assignRole(Role::findOrCreate('super-admin', 'web'));

        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])
            ->assertOk();
    }

    public function test_user_store_requires_name_email_password_and_roles(): void
    {
        $this->postJson('/api/v1/users', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password', 'selectedRoles']);
    }

    public function test_user_update_requires_name_email_and_roles(): void
    {
        $user = User::factory()->create();

        $this->putJson("/api/v1/users/{$user->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'selectedRoles']);
    }

    public function test_role_store_requires_name_and_permissions(): void
    {
        $this->postJson('/api/v1/roles', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'selectedPermission']);
    }

    public function test_role_update_requires_name_and_permissions(): void
    {
        $role = Role::findOrCreate('auditor', 'web');

        $this->putJson("/api/v1/roles/{$role->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'selectedPermission']);
    }
}
