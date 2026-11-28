<?php

namespace Tests\Feature\Api;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Locks the Sanctum ability contract for the v1 REST API (see AGENTS.md):
 *
 *   index/show => {module}-access
 *   store      => {module}-create
 *   update     => {module}-edit (products/customers/categories)
 *                 {module}-update (warehouses)
 *   destroy    => {module}-delete
 *   suppliers  => suppliers-access for every verb
 *   pos/*      => pos-access for every verb
 *   auth/*     => authentication only, no abilities
 */
class AbilityMatrixTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Category $category;

    private Category $emptyCategory;

    private Product $product;

    private Customer $customer;

    private Warehouse $warehouse;

    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->user = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->user->markEmailAsVerified();

        $this->category = Category::create([
            'name' => 'Kategori Matriks',
            'image' => '',
            'description' => '',
        ]);

        $this->emptyCategory = Category::create([
            'name' => 'Kategori Kosong Matriks',
            'image' => '',
            'description' => '',
        ]);

        $this->product = Product::create([
            'title' => 'Produk Matriks',
            'barcode' => 'MATRIX-FIX-001',
            'sku' => 'SKU-MATRIX-FIX-001',
            'image' => '',
            'description' => '',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'category_id' => $this->category->id,
            'tax_rate' => 0,
        ]);

        $this->customer = Customer::create([
            'name' => 'Customer Matriks',
            'no_telp' => '081200000001',
            'address' => 'Jakarta',
            'is_loyalty_member' => false,
        ]);

        $this->warehouse = Warehouse::create([
            'code' => 'MATRIX-WH',
            'name' => 'Gudang Matriks',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->supplier = Supplier::create([
            'name' => 'Supplier Matriks',
            'phone' => '021000001',
        ]);
    }

    /**
     * @return array<string, array{0: string, 1: string, 2: string, 3: array<string, mixed>}>
     */
    public static function abilityCases(): array
    {
        return [
            // Products
            'products index' => ['GET', '/api/v1/products', 'products-access', []],
            'products store' => ['POST', '/api/v1/products', 'products-create', [
                'title' => 'Produk Baru Matriks',
                'barcode' => 'MATRIX-NEW-PROD-001',
                'category_id' => '{category}',
                'buy_price' => 5000,
                'sell_price' => 7500,
            ]],
            'products show' => ['GET', '/api/v1/products/{product}', 'products-access', []],
            'products update' => ['PUT', '/api/v1/products/{product}', 'products-edit', [
                'title' => 'Produk Matriks Diubah',
            ]],
            'products destroy' => ['DELETE', '/api/v1/products/{product}', 'products-delete', []],

            // Customers
            'customers index' => ['GET', '/api/v1/customers', 'customers-access', []],
            'customers store' => ['POST', '/api/v1/customers', 'customers-create', [
                'name' => 'Customer Baru Matriks',
                'no_telp' => '081200000002',
                'address' => 'Bandung',
            ]],
            'customers show' => ['GET', '/api/v1/customers/{customer}', 'customers-access', []],
            'customers update' => ['PUT', '/api/v1/customers/{customer}', 'customers-edit', [
                'name' => 'Customer Matriks Diubah',
            ]],
            'customers destroy' => ['DELETE', '/api/v1/customers/{customer}', 'customers-delete', []],

            // Categories
            'categories index' => ['GET', '/api/v1/categories', 'categories-access', []],
            'categories store' => ['POST', '/api/v1/categories', 'categories-create', [
                'name' => 'Kategori Baru Matriks',
                'description' => 'Kategori baru',
            ]],
            'categories show' => ['GET', '/api/v1/categories/{category}', 'categories-access', []],
            'categories update' => ['PUT', '/api/v1/categories/{category}', 'categories-edit', [
                'name' => 'Kategori Matriks Diubah',
            ]],
            'categories destroy' => ['DELETE', '/api/v1/categories/{emptyCategory}', 'categories-delete', []],

            // Warehouses (update uses -update, not -edit)
            'warehouses index' => ['GET', '/api/v1/warehouses', 'warehouses-access', []],
            'warehouses store' => ['POST', '/api/v1/warehouses', 'warehouses-create', [
                'code' => 'MATRIX-WH-NEW',
                'name' => 'Gudang Baru Matriks',
                'type' => 'branch',
            ]],
            'warehouses show' => ['GET', '/api/v1/warehouses/{warehouse}', 'warehouses-access', []],
            'warehouses update' => ['PUT', '/api/v1/warehouses/{warehouse}', 'warehouses-update', [
                'name' => 'Gudang Matriks Diubah',
            ]],
            'warehouses destroy' => ['DELETE', '/api/v1/warehouses/{warehouse}', 'warehouses-delete', []],

            // Suppliers (every verb uses suppliers-access)
            'suppliers index' => ['GET', '/api/v1/suppliers', 'suppliers-access', []],
            'suppliers store' => ['POST', '/api/v1/suppliers', 'suppliers-access', [
                'name' => 'Supplier Baru Matriks',
                'phone' => '021000002',
            ]],
            'suppliers show' => ['GET', '/api/v1/suppliers/{supplier}', 'suppliers-access', []],
            'suppliers update' => ['PUT', '/api/v1/suppliers/{supplier}', 'suppliers-access', [
                'phone' => '021000003',
            ]],
            'suppliers destroy' => ['DELETE', '/api/v1/suppliers/{supplier}', 'suppliers-access', []],

            // POS (every verb uses pos-access)
            'pos shift read' => ['GET', '/api/v1/pos/shift', 'pos-access', []],
            'pos products read' => ['GET', '/api/v1/pos/products', 'pos-access', []],
            'pos cart write' => ['POST', '/api/v1/pos/cart', 'pos-access', []],
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    #[DataProvider('abilityCases')]
    public function test_route_rejects_wrong_ability_and_accepts_exact_ability(
        string $method,
        string $uri,
        string $ability,
        array $payload
    ): void {
        $uri = $this->resolvePath($uri);
        $payload = $this->resolvePayload($payload);

        // A token minted for something unrelated (e.g. public registration) must be blocked.
        Sanctum::actingAs($this->user, ['user:read']);

        $denied = $this->json($method, $uri, $payload);

        $this->assertSame(
            403,
            $denied->status(),
            sprintf('%s %s should reject a token without [%s] but got %d', $method, $uri, $ability, $denied->status())
        );

        // A token holding exactly the documented ability must clear the ability gate.
        Sanctum::actingAs($this->user, [$ability]);

        $allowed = $this->json($method, $uri, $payload);

        $this->assertNotSame(
            403,
            $allowed->status(),
            sprintf('%s %s should allow a token with [%s] but got 403', $method, $uri, $ability)
        );

        $this->assertLessThan(
            500,
            $allowed->status(),
            sprintf('%s %s with [%s] returned server error %d', $method, $uri, $ability, $allowed->status())
        );
    }

    public function test_auth_me_only_requires_authentication_not_an_ability(): void
    {
        Sanctum::actingAs($this->user, ['user:read']);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_registration_style_token_cannot_reach_pos_routes(): void
    {
        $token = $this->user->createToken('registration', ['user:read'])->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/pos/shift')
            ->assertStatus(403);

        $this->withToken($token)
            ->postJson('/api/v1/pos/cart', [])
            ->assertStatus(403);
    }

    private function resolvePath(string $uri): string
    {
        return str_replace(
            ['{product}', '{customer}', '{category}', '{emptyCategory}', '{warehouse}', '{supplier}'],
            [
                (string) $this->product->id,
                (string) $this->customer->id,
                (string) $this->category->id,
                (string) $this->emptyCategory->id,
                (string) $this->warehouse->id,
                (string) $this->supplier->id,
            ],
            $uri
        );
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function resolvePayload(array $payload): array
    {
        array_walk_recursive($payload, function (mixed &$value): void {
            if (is_string($value)) {
                $value = str_replace('{category}', (string) $this->category->id, $value);
            }
        });

        return $payload;
    }
}
