<?php

namespace Tests\Feature\Pricing;

use App\Models\Category;
use App\Models\PricingRule;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingRuleValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);

        $category = Category::create([
            'name' => 'Kategori Promo Validasi',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test validasi',
        ]);

        $this->product = Product::create([
            'image' => 'product.png',
            'barcode' => 'BRCD-PROMO-01',
            'sku' => 'SKU-PROMO-01',
            'title' => 'Produk Promo Validasi',
            'description' => 'Produk untuk test validasi',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }

    private function basePayload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Promo Validasi',
            'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
            'is_active' => true,
            'priority' => 10,
            'target_type' => PricingRule::TARGET_ALL,
            'customer_scope' => PricingRule::SCOPE_ALL,
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ], $overrides);
    }

    public function test_store_requires_base_fields(): void
    {
        $this->post(route('pricing-rules.store'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors([
                'name',
                'kind',
                'priority',
                'target_type',
                'customer_scope',
                'discount_type',
                'discount_value',
            ]);
    }

    public function test_store_requires_product_when_target_is_product(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'target_type' => PricingRule::TARGET_PRODUCT,
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['product_id']);
    }

    public function test_update_requires_category_when_target_is_category(): void
    {
        $rule = PricingRule::create($this->basePayload());

        $this->put(route('pricing-rules.update', $rule), $this->basePayload([
            'target_type' => PricingRule::TARGET_CATEGORY,
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['category_id']);
    }

    public function test_qty_break_kind_requires_breaks(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'kind' => PricingRule::KIND_QTY_BREAK,
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['qty_breaks']);
    }

    public function test_bundle_kind_requires_two_items(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'kind' => PricingRule::KIND_BUNDLE_PRICE,
            'bundle_items' => [
                ['product_id' => $this->product->id, 'quantity' => 1],
            ],
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['bundle_items']);
    }

    public function test_buy_get_kind_requires_buy_and_get_roles(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'kind' => PricingRule::KIND_BUY_X_GET_Y,
            'buy_get_items' => [
                ['product_id' => $this->product->id, 'role' => 'buy', 'quantity' => 1],
            ],
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['buy_get_items']);
    }

    public function test_percentage_discount_keeps_legacy_max_rule_behavior(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 150,
        ]))
            ->assertRedirect(route('pricing-rules.index'));

        $this->assertDatabaseHas('pricing_rules', [
            'name' => 'Promo Validasi',
            'discount_value' => 150,
        ]);
    }

    public function test_percentage_discount_rejects_value_over_hundred_characters(): void
    {
        $this->post(route('pricing-rules.store'), $this->basePayload([
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => str_repeat('9', 101),
        ]))
            ->assertStatus(302)
            ->assertSessionHasErrors(['discount_value']);
    }

    public function test_preview_returns_validation_errors_as_json(): void
    {
        $this->postJson(route('pricing-rules.preview'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'kind', 'priority', 'target_type', 'customer_scope', 'discount_type', 'discount_value']);
    }
}
