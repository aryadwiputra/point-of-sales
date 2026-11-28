<?php

namespace Tests\Feature\Inventory;

use App\Models\Category;
use App\Models\Supplier;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MasterDataValidationTest extends TestCase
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

    public function test_web_warehouse_store_requires_key_fields(): void
    {
        $this->post(route('settings.warehouses.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['code', 'name', 'type']);
    }

    public function test_api_warehouse_store_requires_key_fields(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.warehouses.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['code', 'name']);
    }

    public function test_supplier_requires_name_on_web_and_api(): void
    {
        $this->post(route('suppliers.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name']);

        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.suppliers.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
    }

    public function test_api_supplier_update_rejects_invalid_email(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $supplier = Supplier::create(['name' => 'Supplier Validasi']);

        $this->putJson(route('api.suppliers.update', $supplier), [
            'email' => 'bukan-email',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_category_requires_unique_name_on_web_and_api(): void
    {
        $this->post(route('categories.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name']);

        $category = Category::create([
            'name' => 'Kategori Duplikat',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test validasi',
        ]);

        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.categories.store'), [
            'name' => $category->name,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
    }

    public function test_unit_requires_key_fields_on_web_and_api(): void
    {
        $this->post(route('settings.units.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['code', 'name', 'symbol']);

        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.settings.units.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['code', 'name', 'symbol']);
    }

    public function test_modifier_group_requires_key_fields(): void
    {
        $this->post(route('modifiers.groups.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name', 'selection_type']);
    }

    public function test_modifier_option_requires_key_fields(): void
    {
        $this->post(route('modifiers.options.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['modifier_group_id', 'name', 'price_delta']);
    }
}
