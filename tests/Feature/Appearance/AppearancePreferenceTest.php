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

    public function test_user_can_persist_compact_density(): void
    {
        $admin = $this->admin();

        $this->assertSame('comfortable', $admin->appearance_density);

        $this->actingAs($admin)
            ->put(route('appearance.update'), $this->payload(['density' => 'compact']))
            ->assertRedirect(route('appearance.edit'));

        $admin->refresh();

        $this->assertSame('compact', $admin->appearance_density);

        // Default account lain tetap comfortable.
        $other = User::where('email', 'manager@gmail.com')->firstOrFail();
        $this->assertSame('comfortable', $other->appearance_density);

        $this->actingAs($admin)
            ->get(route('appearance.edit'))
            ->assertInertia(fn ($page) => $page
                ->where('appearance.density', 'compact'));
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
                'density' => 'tight',
            ]))
            ->assertSessionHasErrors(['theme', 'mode', 'color', 'font', 'density']);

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
            'theme' => 'modern', 'mode' => 'dark', 'color' => 'cafe', 'font' => 'inter', 'density' => 'comfortable',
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
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Categories/Index'));

        $this->actingAs($admin)
            ->get(route('customers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Customers/Index'));

        $this->actingAs($admin)
            ->get(route('suppliers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Suppliers/Index'));

        $this->actingAs($admin)
            ->get(route('pricing-rules.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/PricingRules/Index'));

        $this->actingAs($admin)
            ->get(route('modifiers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Modifiers/Index'));

        $this->actingAs($admin)
            ->get(route('dashboard.access'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Access'));

        $this->actingAs($admin)
            ->get(route('stock-opnames.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/StockOpnames/Index'));

        $this->actingAs($admin)
            ->get(route('stock-transfers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/StockTransfers/Index'));

        $this->actingAs($admin)
            ->get(route('stock-mutations.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/StockMutations/Index'));

        $this->actingAs($admin)
            ->get(route('goods-receivings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/GoodsReceivings/Index'));

        $this->actingAs($admin)
            ->get(route('purchase-orders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/PurchaseOrders/Index'));

        $this->actingAs($admin)
            ->get(route('supplier-returns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/SupplierReturns/Index'));

        $this->actingAs($admin)
            ->get(route('payables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Payables/Index'));

        $this->actingAs($admin)
            ->get(route('receivables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Receivables/Index'));

        $this->actingAs($admin)
            ->get(route('aging.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Aging/Index'));

        $this->actingAs($admin)
            ->get(route('discount-approvals.pending'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/DiscountApprovals'));

        $this->actingAs($admin)
            ->get(route('crm-campaigns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/CrmCampaigns/Index'));

        $this->actingAs($admin)
            ->get(route('crm-reminders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/CrmReminders/Index'));

        $this->actingAs($admin)
            ->get(route('customer-segments.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/CustomerSegments/Index'));

        $this->actingAs($admin)
            ->get(route('customer-vouchers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/CustomerVouchers/Index'));

        $this->actingAs($admin)
            ->get(route('dine-areas.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/DineIn/Areas/Index'));

        $this->actingAs($admin)
            ->get(route('dine-tables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/DineIn/Tables/Index'));

        $this->actingAs($admin)
            ->get(route('dine-orders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/DineIn/Orders/Index'));

        $this->actingAs($admin)
            ->get(route('kitchen.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Kitchen/Index'));

        $this->actingAs($admin)
            ->get(route('kitchen.stations.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Kitchen/Stations/Index'));

        $this->actingAs($admin)
            ->get(route('users.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Users/Index'));

        $this->actingAs($admin)
            ->get(route('users.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Users/Create'));

        $this->actingAs($admin)
            ->get(route('roles.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Roles/Index'));

        $this->actingAs($admin)
            ->get(route('permissions.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Permissions/Index'));

        $this->actingAs($admin)
            ->get(route('reports.sales.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Reports/Sales'));

        $this->actingAs($admin)
            ->get(route('reports.profits.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Reports/Profit'));

        $this->actingAs($admin)
            ->get(route('reports.insights.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Reports/Insights'));

        $this->actingAs($admin)
            ->get(route('appearance.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Settings/Appearance'));

        $this->actingAs($admin)
            ->get(route('audit-logs.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/AuditLogs/Index'));

        $this->actingAs($admin)
            ->get(route('cashier-shifts.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/CashierShifts/Index'));

        $this->actingAs($admin)
            ->get(route('members.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Members/Index'));

        $this->actingAs($admin)
            ->get(route('members.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Members/Create'));

        $this->actingAs($admin)
            ->get(route('sales-returns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/SalesReturns/Index'));

        $this->actingAs($admin)
            ->get(route('sales-returns.create', $this->transactionForTheme($admin)))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/SalesReturns/Create'));

        $this->actingAs($admin)
            ->get(route('settings.store'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Store'));

        $this->actingAs($admin)
            ->get(route('settings.target'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Target'));

        $this->actingAs($admin)
            ->get(route('settings.payments.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Payment'));

        $this->actingAs($admin)
            ->get(route('settings.printer'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Printer'));

        $this->actingAs($admin)
            ->get(route('settings.loyalty'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Loyalty'));

        $this->actingAs($admin)
            ->get(route('settings.bank-accounts.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/BankAccounts'));

        $this->actingAs($admin)
            ->get(route('settings.units.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Units'));

        $this->actingAs($admin)
            ->get(route('price-lists.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/PriceLists'));

        $this->actingAs($admin)
            ->get(route('settings.webhooks.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Webhooks'));

        $this->actingAs($admin)
            ->get(route('settings.outlets.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Dashboard/Settings/Outlets/Index'));

        $this->actingAs($admin)
            ->get(route('profile.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Themes/Modern/Pages/Profile/Edit'));
    }

    public function test_domain_one_pages_fall_back_to_classic_for_classic_accounts(): void
    {
        $admin = $this->admin();
        $admin->forceFill([
            'appearance_theme' => 'classic',
            'appearance_mode' => 'system',
            'appearance_color' => 'indigo',
            'appearance_font' => 'inter',
        ])->save();

        $this->actingAs($admin)
            ->get(route('categories.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Categories/Index'));

        $this->actingAs($admin)
            ->get(route('customers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Customers/Index'));

        $this->actingAs($admin)
            ->get(route('suppliers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Suppliers/Index'));

        $this->actingAs($admin)
            ->get(route('pricing-rules.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/PricingRules/Index'));

        $this->actingAs($admin)
            ->get(route('modifiers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Modifiers/Index'));

        $this->actingAs($admin)
            ->get(route('dashboard.access'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Access'));

        $this->actingAs($admin)
            ->get(route('stock-opnames.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/StockOpnames/Index'));

        $this->actingAs($admin)
            ->get(route('stock-transfers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/StockTransfers/Index'));

        $this->actingAs($admin)
            ->get(route('stock-mutations.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/StockMutations/Index'));

        $this->actingAs($admin)
            ->get(route('goods-receivings.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/GoodsReceivings/Index'));

        $this->actingAs($admin)
            ->get(route('purchase-orders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/PurchaseOrders/Index'));

        $this->actingAs($admin)
            ->get(route('supplier-returns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/SupplierReturns/Index'));

        $this->actingAs($admin)
            ->get(route('payables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Payables/Index'));

        $this->actingAs($admin)
            ->get(route('receivables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Receivables/Index'));

        $this->actingAs($admin)
            ->get(route('aging.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Aging/Index'));

        $this->actingAs($admin)
            ->get(route('discount-approvals.pending'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/DiscountApprovals'));

        $this->actingAs($admin)
            ->get(route('crm-campaigns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/CrmCampaigns/Index'));

        $this->actingAs($admin)
            ->get(route('crm-reminders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/CrmReminders/Index'));

        $this->actingAs($admin)
            ->get(route('customer-segments.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/CustomerSegments/Index'));

        $this->actingAs($admin)
            ->get(route('customer-vouchers.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/CustomerVouchers/Index'));

        $this->actingAs($admin)
            ->get(route('dine-areas.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/DineIn/Areas/Index'));

        $this->actingAs($admin)
            ->get(route('dine-tables.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/DineIn/Tables/Index'));

        $this->actingAs($admin)
            ->get(route('dine-orders.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/DineIn/Orders/Index'));

        $this->actingAs($admin)
            ->get(route('kitchen.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Kitchen/Index'));

        $this->actingAs($admin)
            ->get(route('kitchen.stations.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Kitchen/Stations/Index'));

        $this->actingAs($admin)
            ->get(route('users.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Users/Index'));

        $this->actingAs($admin)
            ->get(route('users.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Users/Create'));

        $this->actingAs($admin)
            ->get(route('roles.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Roles/Index'));

        $this->actingAs($admin)
            ->get(route('permissions.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Permissions/Index'));

        $this->actingAs($admin)
            ->get(route('reports.sales.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Reports/Sales'));

        $this->actingAs($admin)
            ->get(route('reports.profits.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Reports/Profit'));

        $this->actingAs($admin)
            ->get(route('reports.insights.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Reports/Insights'));

        $this->actingAs($admin)
            ->get(route('audit-logs.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/AuditLogs/Index'));

        $this->actingAs($admin)
            ->get(route('cashier-shifts.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/CashierShifts/Index'));

        $this->actingAs($admin)
            ->get(route('members.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Members/Index'));

        $this->actingAs($admin)
            ->get(route('members.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Members/Create'));

        $this->actingAs($admin)
            ->get(route('sales-returns.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/SalesReturns/Index'));

        $this->actingAs($admin)
            ->get(route('sales-returns.create', $this->transactionForTheme($admin)))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/SalesReturns/Create'));

        $this->actingAs($admin)
            ->get(route('settings.store'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Store'));

        $this->actingAs($admin)
            ->get(route('settings.target'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Target'));

        $this->actingAs($admin)
            ->get(route('settings.payments.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Payment'));

        $this->actingAs($admin)
            ->get(route('settings.printer'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Printer'));

        $this->actingAs($admin)
            ->get(route('settings.loyalty'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Loyalty'));

        $this->actingAs($admin)
            ->get(route('settings.bank-accounts.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/BankAccounts'));

        $this->actingAs($admin)
            ->get(route('settings.units.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Units'));

        $this->actingAs($admin)
            ->get(route('price-lists.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/PriceLists'));

        $this->actingAs($admin)
            ->get(route('settings.webhooks.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Webhooks'));

        $this->actingAs($admin)
            ->get(route('settings.outlets.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Dashboard/Settings/Outlets/Index'));

        $this->actingAs($admin)
            ->get(route('profile.edit'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Profile/Edit'));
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
            'density' => 'comfortable',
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

    private function transactionForTheme(User $admin): \App\Models\Transaction
    {
        $shift = \App\Models\CashierShift::create([
            'user_id' => $admin->id,
            'opened_by' => $admin->id,
            'opened_at' => now(),
            'status' => 'open',
            'opening_cash' => 0,
        ]);

        $transaction = \App\Models\Transaction::create([
            'cashier_id' => $admin->id,
            'cashier_shift_id' => $shift->id,
            'invoice' => 'INV-THEME-'.uniqid(),
            'cash' => 10000,
            'change' => 0,
            'discount' => 0,
            'shipping_cost' => 0,
            'grand_total' => 10000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);

        $category = \App\Models\Category::create([
            'name' => 'Kategori Tema '.uniqid(),
            'description' => 'Kategori pengujian tema.',
            'image' => 'category.png',
        ]);

        $product = \App\Models\Product::create([
            'category_id' => $category->id,
            'image' => 'product.png',
            'barcode' => 'BRCD-'.strtoupper(uniqid()),
            'sku' => 'SKU-'.strtoupper(uniqid()),
            'title' => 'Produk Tema',
            'description' => 'Deskripsi produk tema.',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);

        $transaction->details()->create([
            'product_id' => $product->id,
            'qty' => 1,
            'conversion_factor' => 1,
            'price' => 10000,
        ]);

        return $transaction;
    }
}
