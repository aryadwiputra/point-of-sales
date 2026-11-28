<?php

namespace Tests\Feature\Products;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);

        $this->category = Category::create([
            'name' => 'Kategori Validasi',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test validasi',
        ]);
    }

    private function product(): Product
    {
        return Product::create([
            'image' => 'product.png',
            'barcode' => 'BRCD-VALID-01',
            'sku' => 'SKU-VALID-01',
            'title' => 'Produk Validasi',
            'description' => 'Produk untuk test validasi',
            'category_id' => $this->category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }

    public function test_web_store_requires_key_fields(): void
    {
        $this->post(route('products.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['sku', 'title', 'category_id', 'buy_price', 'sell_price', 'stock']);
    }

    public function test_web_update_requires_key_fields(): void
    {
        $product = $this->product();

        $this->put(route('products.update', $product), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['sku', 'title', 'category_id', 'buy_price', 'sell_price']);
    }

    public function test_api_store_requires_key_fields(): void
    {
        Sanctum::actingAs($this->admin, ['*']);

        $this->postJson(route('api.products.store'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'barcode', 'buy_price', 'sell_price']);
    }

    public function test_api_update_rejects_invalid_price_and_tax(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $product = $this->product();

        $this->putJson(route('api.products.update', $product), [
            'buy_price' => -1,
            'tax_rate' => 101,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['buy_price', 'tax_rate']);
    }
}
