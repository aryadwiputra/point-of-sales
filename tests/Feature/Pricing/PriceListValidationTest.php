<?php

namespace Tests\Feature\Pricing;

use App\Models\PriceList;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PriceListValidationTest extends TestCase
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
        $this->withSession($this->recentlyConfirmedSession());
    }

    private function priceList(string $name, string $slug): PriceList
    {
        return PriceList::create([
            'name' => $name,
            'slug' => $slug,
            'customer_scope' => 'all',
            'is_active' => true,
            'priority' => 0,
        ]);
    }

    private function confirmPassword(): void
    {
        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])
            ->assertOk();
    }

    public function test_web_store_requires_key_fields(): void
    {
        $this->post(route('price-lists.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name', 'slug', 'customer_scope']);
    }

    public function test_web_update_requires_key_fields(): void
    {
        $priceList = $this->priceList('Harga Validasi', 'harga-validasi');

        $this->put(route('price-lists.update', $priceList), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['name', 'slug', 'customer_scope']);
    }

    public function test_web_update_item_requires_product_and_price(): void
    {
        $priceList = $this->priceList('Harga Item Validasi', 'harga-item-validasi');

        $this->post(route('price-lists.items.update', $priceList), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['product_id', 'price']);
    }

    public function test_api_store_requires_key_fields(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->confirmPassword();

        $this->postJson(route('api.settings.price-lists.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'slug', 'customer_scope']);
    }

    public function test_api_update_rejects_duplicate_slug(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->confirmPassword();
        $this->priceList('Harga Pertama', 'harga-pertama');
        $priceList = $this->priceList('Harga Kedua', 'harga-kedua');

        $this->putJson(route('api.settings.price-lists.update', $priceList), [
            'name' => 'Harga Kedua',
            'slug' => 'harga-pertama',
            'customer_scope' => 'all',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['slug']);
    }

    public function test_api_update_item_requires_product_and_price(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->confirmPassword();
        $priceList = $this->priceList('Harga Item API', 'harga-item-api');

        $this->patchJson(route('api.settings.price-lists.items.update', $priceList), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['product_id', 'price']);
    }
}
