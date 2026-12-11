<?php

namespace Tests\Feature\Appearance;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AppearancePreferenceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(PermissionSeeder::class);
        $this->seed(RoleSeeder::class);
        $this->seed(UserSeeder::class);
    }

    public function test_guest_cannot_open_or_update_appearance_settings(): void
    {
        $this->get(route('appearance.edit'))->assertRedirect(route('login'));

        $this->put(route('appearance.update'), $this->payload())
            ->assertRedirect(route('login'));

        $this->patchJson(route('appearance.mode'), ['mode' => 'dark'])->assertUnauthorized();
    }

    public function test_new_account_defaults_to_classic_theme_and_system_mode(): void
    {
        $admin = $this->admin();

        $this->assertSame('classic', $admin->appearance_theme);
        $this->assertSame('system', $admin->appearance_mode);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Index')
                ->where('appearance.theme', 'classic')
                ->where('appearance.mode', 'system')
                ->where('appearance.color', 'indigo')
                ->where('appearance.font', 'inter')
            );
    }

    public function test_authenticated_user_updates_only_their_own_preference(): void
    {
        $admin = $this->admin();
        $other = User::where('email', 'manager@gmail.com')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('appearance.update'), $this->payload([
                'theme' => 'modern',
                'mode' => 'dark',
                'color' => 'emerald',
                'font' => 'jakarta',
                'user_id' => $other->id,
            ]))
            ->assertRedirect(route('appearance.edit'));

        $admin->refresh();
        $other->refresh();

        $this->assertSame('modern', $admin->appearance_theme);
        $this->assertSame('dark', $admin->appearance_mode);
        $this->assertSame('emerald', $admin->appearance_color);
        $this->assertSame('jakarta', $admin->appearance_font);

        $this->assertSame('classic', $other->appearance_theme);
        $this->assertSame('system', $other->appearance_mode);
    }

    public function test_invalid_presets_are_rejected_and_leave_the_old_value(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->put(route('appearance.update'), $this->payload([
                'theme' => 'neon',
                'mode' => 'sepia',
                'color' => 'chartreuse',
                'font' => 'comic',
            ]))
            ->assertSessionHasErrors(['theme', 'mode', 'color', 'font']);

        $admin->refresh();

        $this->assertSame('classic', $admin->appearance_theme);
        $this->assertSame('system', $admin->appearance_mode);
        $this->assertSame('indigo', $admin->appearance_color);
        $this->assertSame('inter', $admin->appearance_font);
    }

    public function test_json_update_saves_without_redirecting(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->putJson(route('appearance.update'), $this->payload(['mode' => 'dark']))
            ->assertNoContent();

        $this->assertSame('dark', $admin->fresh()->appearance_mode);
    }

    public function test_user_can_save_cafe_noir_without_changing_other_accounts(): void
    {
        $admin = $this->admin();
        $other = User::factory()->create();

        $this->actingAs($admin)->putJson(route('appearance.update'), [
            'theme' => 'modern', 'mode' => 'dark', 'color' => 'cafe', 'font' => 'inter',
        ])->assertSuccessful();

        $this->assertSame('cafe', $admin->fresh()->appearance_color);
        $this->assertSame('indigo', $other->fresh()->appearance_color);
    }

    public function test_mode_toggle_preserves_other_current_account_preferences(): void
    {
        $admin = $this->admin();
        $admin->forceFill(['appearance_theme' => 'modern', 'appearance_color' => 'rose', 'appearance_font' => 'jakarta'])->save();

        $this->actingAs($admin)
            ->patchJson(route('appearance.mode'), ['mode' => 'dark'])
            ->assertNoContent();

        $admin->refresh();
        $this->assertSame('dark', $admin->appearance_mode);
        $this->assertSame('modern', $admin->appearance_theme);
        $this->assertSame('rose', $admin->appearance_color);
        $this->assertSame('jakarta', $admin->appearance_font);

        $this->actingAs($admin)->patchJson(route('appearance.mode'), ['mode' => 'invalid'])->assertUnprocessable();
        $this->assertSame('dark', $admin->fresh()->appearance_mode);
    }

    public function test_modern_pages_resolve_while_other_pages_use_shared_components(): void
    {
        $admin = $this->admin();
        $this->useModern($admin);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Index'));

        $this->actingAs($admin)
            ->get(route('products.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Products/Index'));

        $this->actingAs($admin)
            ->get(route('categories.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Categories/Index'));

        $this->actingAs($admin)
            ->get(route('appearance.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Settings/Appearance'));
    }

    public function test_product_creation_uses_the_account_theme(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin)->get(route('products.create'))
            ->assertOk()->assertInertia(fn ($page) => $page->component('Dashboard/Products/Create'));

        $this->useModern($admin);
        $this->actingAs($admin)->get(route('products.create'))
            ->assertOk()->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Products/Create'));
    }

    public function test_product_edit_uses_the_account_theme(): void
    {
        $admin = $this->admin();
        $category = Category::create(['name' => 'Test', 'image' => 'test.jpg', 'description' => 'Test']);
        $product = Product::create([
            'image' => 'test.jpg', 'barcode' => 'TEST-123', 'sku' => 'SKU-TEST',
            'title' => 'Produk uji', 'description' => 'Test', 'category_id' => $category->id,
            'buy_price' => 1000, 'sell_price' => 2000, 'stock' => 0, 'tax_rate' => 0,
        ]);
        $this->actingAs($admin)->get(route('products.edit', $product))
            ->assertOk()->assertInertia(fn ($page) => $page->component('Dashboard/Products/Edit'));

        $this->useModern($admin);
        $this->actingAs($admin)->get(route('products.edit', $product))
            ->assertOk()->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Products/Edit')
            ->where('product.id', $product->id));
    }

    public function test_switching_back_to_classic_restores_classic_pages(): void
    {
        $admin = $this->admin();
        $this->useModern($admin);

        $this->actingAs($admin)
            ->put(route('appearance.update'), $this->payload(['theme' => 'classic']))
            ->assertRedirect(route('appearance.edit'));

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Index'));
    }

    public function test_unknown_stored_values_fall_back_to_safe_defaults(): void
    {
        $admin = $this->admin();

        DB::table('users')->where('id', $admin->id)->update([
            'appearance_theme' => 'unexpected',
            'appearance_mode' => 'unexpected',
            'appearance_color' => 'unexpected',
            'appearance_font' => 'unexpected',
        ]);

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Index')
                ->where('appearance.theme', 'classic')
                ->where('appearance.mode', 'system')
                ->where('appearance.color', 'indigo')
                ->where('appearance.font', 'inter')
            );
    }

    public function test_sequential_requests_isolate_preferences_across_accounts(): void
    {
        $admin = $this->admin();
        $manager = User::where('email', 'manager@gmail.com')->firstOrFail();
        $manager->markEmailAsVerified();

        $this->useModern($admin);
        $admin->forceFill(['appearance_mode' => 'dark', 'appearance_color' => 'emerald', 'appearance_font' => 'jakarta'])->save();

        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Themes/Modern/Pages/Dashboard/Index')
                ->where('appearance.theme', 'modern')
                ->where('appearance.mode', 'dark')
                ->where('appearance.color', 'emerald')
                ->where('appearance.font', 'jakarta')
            );

        $this->actingAs($manager)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard/Index')
                ->where('appearance.theme', 'classic')
                ->where('appearance.mode', 'system')
                ->where('appearance.color', 'indigo')
                ->where('appearance.font', 'inter')
            );
    }

    private function admin(): User
    {
        $admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $admin->markEmailAsVerified();

        return $admin;
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'theme' => 'modern',
            'mode' => 'light',
            'color' => 'indigo',
            'font' => 'inter',
        ], $overrides);
    }

    private function useModern(User $user): void
    {
        $user->forceFill([
            'appearance_theme' => 'modern',
            'appearance_mode' => 'light',
            'appearance_color' => 'indigo',
            'appearance_font' => 'inter',
        ])->save();
    }
}
