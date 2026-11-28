<?php

namespace Tests\Feature\Authorization;

use App\Models\BankAccount;
use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerCampaign;
use App\Models\CustomerVoucher;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\Payable;
use App\Models\PriceList;
use App\Models\PricingRule;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\Receivable;
use App\Models\Supplier;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ValidationOrderTest extends TestCase
{
    use RefreshDatabase;

    private Outlet $allowedOutlet;

    private Outlet $blockedOutlet;

    private Warehouse $allowedWarehouse;

    private Warehouse $blockedWarehouse;

    private User $allowedUser;

    private User $blockedUser;

    private Customer $customer;

    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->allowedOutlet = $this->makeOutlet('AAA');
        $this->blockedOutlet = $this->makeOutlet('BBB');
        $this->allowedWarehouse = $this->makeWarehouse($this->allowedOutlet, 'WH-AAA');
        $this->blockedWarehouse = $this->makeWarehouse($this->blockedOutlet, 'WH-BBB');

        $this->allowedUser = $this->makeUser($this->allowedOutlet, [
            'payment-settings-update',
            'cashier-shifts-access',
            'payables-access',
            'payables-pay',
            'receivables-access',
            'receivables-pay',
            'price-lists-update',
            'pricing-rules-update',
            'dine-tables-access',
            'dine-tables-update',
            'dine-bills-process',
            'customer-vouchers-update',
            'crm-campaigns-update',
            'warehouses-update',
        ]);
        $this->blockedUser = $this->makeUser($this->blockedOutlet, ['cashier-shifts-access']);

        $this->makeShift($this->allowedUser, $this->allowedWarehouse);
        $this->makeShift($this->blockedUser, $this->blockedWarehouse);

        $this->customer = Customer::create([
            'name' => 'Validation Customer',
            'no_telp' => '628123456789',
            'address' => 'Jl. Validation',
        ]);

        $this->supplier = Supplier::create([
            'name' => 'Validation Supplier',
        ]);
    }

    public function test_web_bank_account_update_checks_access_before_validation(): void
    {
        $allowed = $this->makeBankAccount($this->allowedOutlet);
        $blocked = $this->makeBankAccount($this->blockedOutlet);
        $payload = [
            'bank_name' => 'BCA',
            'account_number' => '123456789',
            'account_name' => 'Updated Account',
            'is_active' => true,
        ];

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('settings.bank-accounts.update', $blocked), [])
            ->assertNotFound();

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('settings.bank-accounts.update', $blocked), $payload)
            ->assertNotFound();

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('settings.bank-accounts.update', $allowed), [])
            ->assertSessionHasErrors(['bank_name', 'account_number', 'account_name']);

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('settings.bank-accounts.update', $allowed), $payload)
            ->assertRedirect(route('settings.bank-accounts.index'));
    }

    public function test_api_bank_account_update_checks_access_before_validation(): void
    {
        $allowed = $this->makeBankAccount($this->allowedOutlet);
        $blocked = $this->makeBankAccount($this->blockedOutlet);
        $payload = [
            'bank_name' => 'BCA',
            'account_number' => '123456789',
            'account_name' => 'Updated Account',
            'is_active' => true,
        ];

        $this->apiAs($this->allowedUser, ['payment-settings-update']);

        $this->putJson(route('api.settings.bank-accounts.update', $blocked), [])->assertNotFound();
        $this->putJson(route('api.settings.bank-accounts.update', $blocked), $payload)->assertNotFound();
        $this->putJson(route('api.settings.bank-accounts.update', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['bank_name', 'account_number', 'account_name']);
        $this->putJson(route('api.settings.bank-accounts.update', $allowed), $payload)->assertOk();
    }

    public function test_web_cash_movement_checks_access_before_validation(): void
    {
        $allowed = $this->makeShift($this->allowedUser, $this->allowedWarehouse);
        $blocked = $this->makeShift($this->blockedUser, $this->blockedWarehouse);
        $payload = ['type' => 'in', 'amount' => 1000];

        $this->actingAs($this->allowedUser)
            ->post(route('cashier-shifts.cash-movements.store', $blocked), [])
            ->assertNotFound();

        $this->actingAs($this->allowedUser)
            ->post(route('cashier-shifts.cash-movements.store', $blocked), $payload)
            ->assertNotFound();

        $this->actingAs($this->allowedUser)
            ->post(route('cashier-shifts.cash-movements.store', $allowed), [])
            ->assertSessionHasErrors(['type', 'amount']);

        $this->actingAs($this->allowedUser)
            ->post(route('cashier-shifts.cash-movements.store', $allowed), $payload)
            ->assertRedirect();
    }

    public function test_api_cash_movement_checks_access_before_validation(): void
    {
        $allowed = $this->makeShift($this->allowedUser, $this->allowedWarehouse);
        $blocked = $this->makeShift($this->blockedUser, $this->blockedWarehouse);
        $payload = ['type' => 'in', 'amount' => 1000];

        $this->apiAs($this->allowedUser, ['cashier-shifts-access']);

        $this->postJson(route('api.cashier-shifts.cash-movements.store', $blocked), [])->assertNotFound();
        $this->postJson(route('api.cashier-shifts.cash-movements.store', $blocked), $payload)->assertNotFound();
        $this->postJson(route('api.cashier-shifts.cash-movements.store', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['type', 'amount']);
        $this->postJson(route('api.cashier-shifts.cash-movements.store', $allowed), $payload)->assertSuccessful();
    }

    public function test_web_receivables_check_access_before_validation(): void
    {
        $allowed = $this->makeReceivable($this->allowedWarehouse);
        $blocked = $this->makeReceivable($this->blockedWarehouse);
        $payPayload = ['amount' => 1000, 'paid_at' => now()->toDateString(), 'method' => 'cash'];

        $this->actingAs($this->allowedUser)
            ->post(route('receivables.pay', $blocked), [])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->post(route('receivables.pay', $blocked), $payPayload)
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->post(route('receivables.pay', $allowed), [])
            ->assertSessionHasErrors(['amount', 'paid_at', 'method']);
        $this->actingAs($this->allowedUser)
            ->post(route('receivables.pay', $allowed), $payPayload)
            ->assertRedirect(route('receivables.show', $allowed));

        $this->actingAs($this->allowedUser)
            ->patch(route('receivables.collection-notes', $blocked), [])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->patch(route('receivables.collection-notes', $blocked), ['collection_notes' => 'Catatan'])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->patch(route('receivables.collection-notes', $allowed), ['collection_notes' => str_repeat('a', 2001)])
            ->assertSessionHasErrors('collection_notes');
        $this->actingAs($this->allowedUser)
            ->patch(route('receivables.collection-notes', $allowed), ['collection_notes' => 'Catatan'])
            ->assertRedirect();
    }

    public function test_api_receivables_check_access_before_validation(): void
    {
        $allowed = $this->makeReceivable($this->allowedWarehouse);
        $blocked = $this->makeReceivable($this->blockedWarehouse);
        $payPayload = ['amount' => 1000, 'paid_at' => now()->toDateString(), 'method' => 'cash'];

        $this->apiAs($this->allowedUser, ['receivables-access', 'receivables-pay']);

        $this->postJson(route('api.receivables.pay', $blocked), [])->assertNotFound();
        $this->postJson(route('api.receivables.pay', $blocked), $payPayload)->assertNotFound();
        $this->postJson(route('api.receivables.pay', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount', 'paid_at', 'method']);
        $this->postJson(route('api.receivables.pay', $allowed), $payPayload)->assertOk();

        $this->patchJson(route('api.receivables.collection-notes', $blocked), [])->assertNotFound();
        $this->patchJson(route('api.receivables.collection-notes', $blocked), ['collection_notes' => 'Catatan'])->assertNotFound();
        $this->patchJson(route('api.receivables.collection-notes', $allowed), ['collection_notes' => str_repeat('a', 2001)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('collection_notes');
        $this->patchJson(route('api.receivables.collection-notes', $allowed), ['collection_notes' => 'Catatan'])->assertOk();
    }

    public function test_web_payable_pay_checks_access_before_validation(): void
    {
        $allowed = $this->makePayable($this->allowedWarehouse);
        $blocked = $this->makePayable($this->blockedWarehouse);
        $payload = ['amount' => 1000, 'paid_at' => now()->toDateString(), 'method' => 'cash'];

        $this->actingAs($this->allowedUser)
            ->post(route('payables.pay', $blocked), [])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->post(route('payables.pay', $blocked), $payload)
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->post(route('payables.pay', $allowed), [])
            ->assertSessionHasErrors(['amount', 'paid_at', 'method']);
        $this->actingAs($this->allowedUser)
            ->post(route('payables.pay', $allowed), $payload)
            ->assertRedirect(route('payables.show', $allowed));
    }

    public function test_api_payable_pay_checks_access_before_validation(): void
    {
        $allowed = $this->makePayable($this->allowedWarehouse);
        $blocked = $this->makePayable($this->blockedWarehouse);
        $payload = ['amount' => 1000, 'paid_at' => now()->toDateString(), 'method' => 'cash'];

        $this->apiAs($this->allowedUser, ['payables-access', 'payables-pay']);

        $this->postJson(route('api.payables.pay', $blocked), [])->assertNotFound();
        $this->postJson(route('api.payables.pay', $blocked), $payload)->assertNotFound();
        $this->postJson(route('api.payables.pay', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount', 'paid_at', 'method']);
        $this->postJson(route('api.payables.pay', $allowed), $payload)->assertOk();
    }

    public function test_web_price_lists_check_access_before_validation(): void
    {
        $allowed = $this->makePriceList($this->allowedOutlet);
        $blocked = $this->makePriceList($this->blockedOutlet);
        $product = $this->makeProduct();
        $listPayload = ['name' => 'Updated List', 'slug' => 'updated-list', 'customer_scope' => 'all'];
        $itemPayload = ['product_id' => $product->id, 'price' => 5000];

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('price-lists.update', $blocked), [])
            ->assertNotFound();
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('price-lists.update', $blocked), $listPayload)
            ->assertNotFound();
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('price-lists.update', $allowed), [])
            ->assertSessionHasErrors(['name', 'slug', 'customer_scope']);
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->put(route('price-lists.update', $allowed), $listPayload)
            ->assertRedirect();

        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->post(route('price-lists.items.update', $blocked), [])
            ->assertNotFound();
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->post(route('price-lists.items.update', $blocked), $itemPayload)
            ->assertNotFound();
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->post(route('price-lists.items.update', $allowed), [])
            ->assertSessionHasErrors(['product_id', 'price']);
        $this->withSession($this->recentlyConfirmedSession())->actingAs($this->allowedUser)
            ->post(route('price-lists.items.update', $allowed), $itemPayload)
            ->assertRedirect();
    }

    public function test_api_price_lists_check_access_before_validation(): void
    {
        $allowed = $this->makePriceList($this->allowedOutlet);
        $blocked = $this->makePriceList($this->blockedOutlet);
        $product = $this->makeProduct();
        $listPayload = ['name' => 'Updated List', 'slug' => 'updated-list', 'customer_scope' => 'all'];
        $itemPayload = ['product_id' => $product->id, 'price' => 5000];

        $this->apiAs($this->allowedUser, ['price-lists-update']);

        $this->putJson(route('api.settings.price-lists.update', $blocked), [])->assertNotFound();
        $this->putJson(route('api.settings.price-lists.update', $blocked), $listPayload)->assertNotFound();
        $this->putJson(route('api.settings.price-lists.update', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'slug', 'customer_scope']);
        $this->putJson(route('api.settings.price-lists.update', $allowed), $listPayload)->assertOk();

        $this->patchJson(route('api.settings.price-lists.items.update', $blocked), [])->assertNotFound();
        $this->patchJson(route('api.settings.price-lists.items.update', $blocked), $itemPayload)->assertNotFound();
        $this->patchJson(route('api.settings.price-lists.items.update', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['product_id', 'price']);
        $this->patchJson(route('api.settings.price-lists.items.update', $allowed), $itemPayload)->assertOk();
    }

    public function test_web_pricing_rule_update_checks_access_before_validation(): void
    {
        $allowed = $this->makePricingRule($this->allowedOutlet);
        $blocked = $this->makePricingRule($this->blockedOutlet);
        $payload = [
            'name' => 'Updated Rule',
            'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
            'priority' => 0,
            'target_type' => PricingRule::TARGET_ALL,
            'customer_scope' => PricingRule::SCOPE_ALL,
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ];

        $this->actingAs($this->allowedUser)
            ->put(route('pricing-rules.update', $blocked), [])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->put(route('pricing-rules.update', $blocked), $payload)
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->put(route('pricing-rules.update', $allowed), [])
            ->assertSessionHasErrors(['name', 'kind', 'priority', 'target_type', 'customer_scope', 'discount_type', 'discount_value']);
        $this->actingAs($this->allowedUser)
            ->put(route('pricing-rules.update', $allowed), $payload)
            ->assertRedirect(route('pricing-rules.index'));
    }

    public function test_api_pricing_rule_update_checks_access_before_validation(): void
    {
        $allowed = $this->makePricingRule($this->allowedOutlet);
        $blocked = $this->makePricingRule($this->blockedOutlet);
        $payload = [
            'name' => 'Updated Rule',
            'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
            'priority' => 0,
            'target_type' => PricingRule::TARGET_ALL,
            'customer_scope' => PricingRule::SCOPE_ALL,
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ];

        $this->apiAs($this->allowedUser, ['pricing-rules-update']);

        $this->putJson(route('api.pricing-rules.update', $blocked), [])->assertNotFound();
        $this->putJson(route('api.pricing-rules.update', $blocked), $payload)->assertNotFound();
        $this->putJson(route('api.pricing-rules.update', $allowed), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'kind', 'priority', 'target_type', 'customer_scope', 'discount_type', 'discount_value']);
        $this->putJson(route('api.pricing-rules.update', $allowed), $payload)->assertOk();
    }

    public function test_web_dine_area_and_table_check_access_before_validation(): void
    {
        $allowedArea = $this->makeDineArea($this->allowedOutlet);
        $blockedArea = $this->makeDineArea($this->blockedOutlet);
        $allowedTable = $this->makeDineTable($allowedArea);
        $blockedTable = $this->makeDineTable($blockedArea);
        $areaPayload = ['name' => 'Updated Area', 'sort_order' => 0, 'is_active' => true];
        $tablePayload = [
            'dine_area_id' => $allowedArea->id,
            'name' => 'Updated Table',
            'capacity' => 4,
            'pos_x' => 1,
            'pos_y' => 1,
            'shape' => 'circle',
            'sort_order' => 0,
            'is_active' => true,
        ];

        $this->actingAs($this->allowedUser)->put(route('dine-areas.update', $blockedArea), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('dine-areas.update', $blockedArea), $areaPayload)->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('dine-areas.update', $allowedArea), [])
            ->assertSessionHasErrors('name');
        $this->actingAs($this->allowedUser)->put(route('dine-areas.update', $allowedArea), $areaPayload)->assertRedirect();

        $this->actingAs($this->allowedUser)->patch(route('dine-tables.update', $blockedTable), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->patch(route('dine-tables.update', $blockedTable), $tablePayload)->assertNotFound();
        $this->actingAs($this->allowedUser)->patch(route('dine-tables.update', $allowedTable), [])
            ->assertSessionHasErrors(['name']);
        $this->actingAs($this->allowedUser)->patch(route('dine-tables.update', $allowedTable), $tablePayload)->assertRedirect();
    }

    public function test_api_dine_area_and_table_check_access_before_validation(): void
    {
        $allowedArea = $this->makeDineArea($this->allowedOutlet);
        $blockedArea = $this->makeDineArea($this->blockedOutlet);
        $allowedTable = $this->makeDineTable($allowedArea);
        $blockedTable = $this->makeDineTable($blockedArea);
        $areaPayload = ['name' => 'Updated Area', 'sort_order' => 0, 'is_active' => true];
        $tablePayload = [
            'dine_area_id' => $allowedArea->id,
            'name' => 'Updated Table',
            'capacity' => 4,
            'pos_x' => 1,
            'pos_y' => 1,
            'shape' => 'circle',
            'sort_order' => 0,
            'is_active' => true,
        ];

        $this->apiAs($this->allowedUser, ['dine-tables-update']);

        $this->patchJson(route('api.dine-areas.update', $blockedArea), [])->assertNotFound();
        $this->patchJson(route('api.dine-areas.update', $blockedArea), $areaPayload)->assertNotFound();
        $this->patchJson(route('api.dine-areas.update', $allowedArea), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
        $this->patchJson(route('api.dine-areas.update', $allowedArea), $areaPayload)->assertOk();

        $this->patchJson(route('api.dine-tables.update', $blockedTable), [])->assertNotFound();
        $this->patchJson(route('api.dine-tables.update', $blockedTable), $tablePayload)->assertNotFound();
        $this->patchJson(route('api.dine-tables.update', $allowedTable), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
        $this->patchJson(route('api.dine-tables.update', $allowedTable), $tablePayload)->assertOk();
    }

    public function test_web_dine_bills_check_access_before_validation(): void
    {
        $allowed = $this->makeDineBill($this->allowedOutlet, true);
        $blocked = $this->makeDineBill($this->blockedOutlet, true);
        $validItemIds = ['item_ids' => [$allowed['item']->id]];
        $validReason = ['reason' => 'Salah input'];
        $validSettle = ['cash' => 20000];

        $this->actingAs($this->allowedUser)->post(route('dine-bills.split', $blocked['bill']), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-bills.split', $blocked['bill']), $validItemIds)->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-bills.split', $allowed['bill']), [])
            ->assertSessionHasErrors('item_ids');

        $this->actingAs($this->allowedUser)->delete(route('dine-bills.void-item', [$blocked['bill'], $blocked['item']]), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->delete(route('dine-bills.void-item', [$blocked['bill'], $blocked['item']]), $validReason)->assertNotFound();
        $this->actingAs($this->allowedUser)->delete(route('dine-bills.void-item', [$allowed['bill'], $allowed['item']]), [])
            ->assertSessionHasErrors('reason');

        $this->actingAs($this->allowedUser)->post(route('dine-bills.settle', $blocked['bill']), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-bills.settle', $blocked['bill']), $validSettle)->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-bills.settle', $allowed['bill']), ['discount' => -1])
            ->assertSessionHasErrors('discount');
        $this->actingAs($this->allowedUser)->post(route('dine-bills.settle', $allowed['bill']), $validSettle)->assertRedirect();
    }

    public function test_web_dine_sessions_check_access_before_validation(): void
    {
        $allowedArea = $this->makeDineArea($this->allowedOutlet);
        $blockedArea = $this->makeDineArea($this->blockedOutlet);
        $allowedTable = $this->makeDineTable($allowedArea);
        $blockedTable = $this->makeDineTable($blockedArea);
        $allowedSession = $this->makeDineSession($allowedTable, $this->allowedUser);
        $blockedSession = $this->makeDineSession($blockedTable, $this->blockedUser);
        $targetTable = $this->makeDineTable($allowedArea);
        $targetSession = $this->makeDineSession($targetTable, $this->allowedUser);

        $this->actingAs($this->allowedUser)->post(route('dine-sessions.store', $blockedTable), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.store', $blockedTable), ['guest_count' => 2])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.store', $allowedTable), ['guest_count' => 0])
            ->assertSessionHasErrors('guest_count');
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.store', $allowedTable), ['guest_count' => 2])->assertRedirect();

        $this->actingAs($this->allowedUser)->post(route('dine-sessions.move', $blockedSession), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.move', $blockedSession), ['dine_table_id' => $targetTable->id])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.move', $allowedSession), [])
            ->assertSessionHasErrors('dine_table_id');
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.move', $allowedSession), ['dine_table_id' => $targetTable->id])->assertRedirect();

        $this->actingAs($this->allowedUser)->post(route('dine-sessions.merge', $blockedSession), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.merge', $blockedSession), ['target_session_id' => $targetSession->id])->assertNotFound();
        $this->actingAs($this->allowedUser)->post(route('dine-sessions.merge', $allowedSession), [])
            ->assertSessionHasErrors('target_session_id');
    }

    public function test_web_voucher_and_campaign_check_access_before_validation(): void
    {
        $allowedVoucher = $this->makeVoucher($this->allowedOutlet);
        $blockedVoucher = $this->makeVoucher($this->blockedOutlet);
        $voucherPayload = [
            'customer_id' => $this->customer->id,
            'code' => $allowedVoucher->code,
            'name' => 'Updated Voucher',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 1000,
            'is_active' => true,
        ];

        $this->actingAs($this->allowedUser)->put(route('customer-vouchers.update', $blockedVoucher), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('customer-vouchers.update', $blockedVoucher), $voucherPayload)->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('customer-vouchers.update', $allowedVoucher), [])
            ->assertSessionHasErrors(['customer_id', 'name', 'discount_type', 'discount_value']);
        $this->actingAs($this->allowedUser)->put(route('customer-vouchers.update', $allowedVoucher), $voucherPayload)
            ->assertRedirect(route('customer-vouchers.index'));

        $allowedCampaign = $this->makeCampaign($this->allowedOutlet);
        $blockedCampaign = $this->makeCampaign($this->blockedOutlet);
        $campaignPayload = [
            'name' => 'Updated Campaign',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'message_template' => 'Halo',
        ];

        $this->actingAs($this->allowedUser)->put(route('crm-campaigns.update', $blockedCampaign), [])->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('crm-campaigns.update', $blockedCampaign), $campaignPayload)->assertNotFound();
        $this->actingAs($this->allowedUser)->put(route('crm-campaigns.update', $allowedCampaign), [])
            ->assertSessionHasErrors(['name', 'type', 'channel']);
        $this->actingAs($this->allowedUser)->put(route('crm-campaigns.update', $allowedCampaign), $campaignPayload)
            ->assertRedirect(route('crm-campaigns.show', $allowedCampaign));
    }

    public function test_api_voucher_and_campaign_check_access_before_validation(): void
    {
        $allowedVoucher = $this->makeVoucher($this->allowedOutlet);
        $blockedVoucher = $this->makeVoucher($this->blockedOutlet);
        $voucherPayload = [
            'customer_id' => $this->customer->id,
            'code' => $allowedVoucher->code,
            'name' => 'Updated Voucher',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 1000,
            'is_active' => true,
        ];

        $this->apiAs($this->allowedUser, ['customer-vouchers-access', 'customer-vouchers-update']);

        $this->putJson(route('api.customer-vouchers.update', $blockedVoucher), [])->assertNotFound();
        $this->putJson(route('api.customer-vouchers.update', $blockedVoucher), $voucherPayload)->assertNotFound();
        $this->putJson(route('api.customer-vouchers.update', $allowedVoucher), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'name', 'discount_type', 'discount_value']);
        $this->putJson(route('api.customer-vouchers.update', $allowedVoucher), $voucherPayload)->assertOk();

        $this->apiAs($this->allowedUser, ['crm-campaigns-access', 'crm-campaigns-update']);

        $allowedCampaign = $this->makeCampaign($this->allowedOutlet);
        $blockedCampaign = $this->makeCampaign($this->blockedOutlet);
        $campaignPayload = [
            'name' => 'Updated Campaign',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'message_template' => 'Halo',
        ];

        $this->putJson(route('api.crm-campaigns.update', $blockedCampaign), [])->assertNotFound();
        $this->putJson(route('api.crm-campaigns.update', $blockedCampaign), $campaignPayload)->assertNotFound();
        $this->putJson(route('api.crm-campaigns.update', $allowedCampaign), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'type', 'channel']);
        $this->putJson(route('api.crm-campaigns.update', $allowedCampaign), $campaignPayload)->assertOk();
    }

    public function test_web_warehouse_update_checks_access_before_validation(): void
    {
        $payload = [
            'code' => 'WH-AAA-UPDATED',
            'name' => 'Updated Warehouse',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
        ];

        $this->actingAs($this->allowedUser)
            ->put(route('settings.warehouses.update', $this->blockedWarehouse), [])
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->put(route('settings.warehouses.update', $this->blockedWarehouse), $payload)
            ->assertNotFound();
        $this->actingAs($this->allowedUser)
            ->put(route('settings.warehouses.update', $this->allowedWarehouse), [])
            ->assertSessionHasErrors(['code', 'name', 'type']);
        $this->actingAs($this->allowedUser)
            ->put(route('settings.warehouses.update', $this->allowedWarehouse), $payload)
            ->assertRedirect();
    }

    public function test_api_warehouse_update_checks_access_before_validation(): void
    {
        $payload = [
            'code' => 'WH-AAA-UPDATED',
            'name' => 'Updated Warehouse',
            'type' => 'branch',
            'is_active' => true,
        ];

        $this->apiAs($this->allowedUser, ['warehouses-update']);

        $this->putJson(route('api.warehouses.update', $this->blockedWarehouse), ['type' => 'invalid'])->assertNotFound();
        $this->putJson(route('api.warehouses.update', $this->blockedWarehouse), $payload)->assertNotFound();
        $this->putJson(route('api.warehouses.update', $this->allowedWarehouse), ['type' => 'invalid'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['type']);
        $this->putJson(route('api.warehouses.update', $this->allowedWarehouse), $payload)->assertOk();
    }

    private function apiAs(User $user, array $abilities): void
    {
        Sanctum::actingAs($user, $abilities);

        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])->assertOk();
    }

    private function makeUser(?Outlet $outlet, array $permissions = []): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        if ($outlet) {
            $user->outlets()->attach($outlet->id, ['is_default' => true]);
        }

        if ($permissions !== []) {
            $user->givePermissionTo($permissions);
        }

        return $user;
    }

    private function makeOutlet(string $code): Outlet
    {
        return Outlet::create([
            'code' => $code,
            'name' => 'Outlet '.$code,
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);
    }

    private function makeWarehouse(Outlet $outlet, string $code): Warehouse
    {
        return Warehouse::create([
            'outlet_id' => $outlet->id,
            'code' => $code,
            'name' => 'Warehouse '.$code,
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
        ]);
    }

    private function makeBankAccount(Outlet $outlet): BankAccount
    {
        return BankAccount::create([
            'outlet_id' => $outlet->id,
            'bank_name' => 'BCA',
            'account_number' => '111-'.$outlet->id,
            'account_name' => 'Account '.$outlet->code,
            'is_active' => true,
            'sort_order' => 0,
        ]);
    }

    private function makeShift(User $user, Warehouse $warehouse): CashierShift
    {
        return CashierShift::create([
            'user_id' => $user->id,
            'warehouse_id' => $warehouse->id,
            'opened_by' => $user->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'expected_cash' => 100000,
            'status' => CashierShift::STATUS_OPEN,
        ]);
    }

    private function makeReceivable(Warehouse $warehouse): Receivable
    {
        $transaction = Transaction::create([
            'cashier_id' => $this->allowedUser->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => 'INV-'.Str::upper(Str::random(10)),
            'cash' => 1000,
            'change' => 0,
            'discount' => 0,
            'shipping_cost' => 0,
            'grand_total' => 100000,
            'payment_method' => 'cash',
            'payment_status' => 'unpaid',
        ]);

        return Receivable::create([
            'transaction_id' => $transaction->id,
            'customer_id' => $this->customer->id,
            'invoice' => $transaction->invoice,
            'total' => 100000,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function makePayable(Warehouse $warehouse): Payable
    {
        $order = PurchaseOrder::create([
            'warehouse_id' => $warehouse->id,
            'document_number' => 'PO-'.Str::upper(Str::random(10)),
            'status' => 'draft',
        ]);

        return Payable::create([
            'purchase_order_id' => $order->id,
            'supplier_id' => $this->supplier->id,
            'document_number' => 'PY-'.Str::upper(Str::random(10)),
            'total' => 100000,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function makePriceList(Outlet $outlet): PriceList
    {
        return PriceList::create([
            'name' => 'List '.Str::upper(Str::random(5)),
            'slug' => 'list-'.Str::lower(Str::random(10)),
            'outlet_id' => $outlet->id,
            'customer_scope' => 'all',
            'is_active' => true,
            'priority' => 0,
        ]);
    }

    private function makePricingRule(Outlet $outlet): PricingRule
    {
        return PricingRule::create([
            'name' => 'Rule '.Str::upper(Str::random(5)),
            'outlet_id' => $outlet->id,
            'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
            'is_active' => true,
            'priority' => 0,
            'target_type' => PricingRule::TARGET_ALL,
            'customer_scope' => PricingRule::SCOPE_ALL,
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ]);
    }

    private function makeProduct(): Product
    {
        $category = Category::create([
            'name' => 'Category '.Str::upper(Str::random(5)),
            'image' => 'category.png',
            'description' => 'Category',
        ]);

        return Product::create([
            'category_id' => $category->id,
            'image' => 'product.png',
            'barcode' => 'BC-'.Str::upper(Str::random(10)),
            'sku' => 'SKU-'.Str::upper(Str::random(10)),
            'title' => 'Product '.Str::upper(Str::random(5)),
            'description' => 'Product',
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 0,
            'tax_rate' => 0,
        ]);
    }

    private function makeDineArea(Outlet $outlet): DineArea
    {
        return DineArea::create([
            'name' => 'Area '.Str::upper(Str::random(5)),
            'outlet_id' => $outlet->id,
            'is_active' => true,
        ]);
    }

    private function makeDineTable(DineArea $area): DiningTable
    {
        return DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Table '.Str::upper(Str::random(5)),
            'capacity' => 4,
            'is_active' => true,
            'sort_order' => 0,
            'token' => (string) Str::uuid(),
        ]);
    }

    private function makeDineSession(DiningTable $table, User $user): DineSession
    {
        return DineSession::create([
            'dine_table_id' => $table->id,
            'status' => DineSession::STATUS_OPEN,
            'opened_by' => $user->id,
            'opened_at' => now(),
        ]);
    }

    private function makeDineBill(Outlet $outlet, bool $withItem): array
    {
        $area = $this->makeDineArea($outlet);
        $table = $this->makeDineTable($area);
        $session = $this->makeDineSession($table, $this->allowedUser);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);

        $item = null;

        if ($withItem) {
            $product = $this->makeProduct();
            $order = DineOrder::create([
                'dine_table_id' => $table->id,
                'dine_session_id' => $session->id,
                'access_token' => (string) Str::uuid(),
                'status' => DineOrder::STATUS_ACCEPTED,
                'source' => DineOrder::SOURCE_STAFF,
                'subtotal' => 10000,
            ]);

            $item = $order->items()->create([
                'dine_bill_id' => $bill->id,
                'product_id' => $product->id,
                'qty' => 1,
                'price' => 10000,
                'unit_cost' => 5000,
                'tax_type' => 'exclusive',
                'tax_rate' => 0,
            ]);
        }

        return ['bill' => $bill, 'item' => $item];
    }

    private function makeVoucher(Outlet $outlet): CustomerVoucher
    {
        return CustomerVoucher::create([
            'customer_id' => $this->customer->id,
            'outlet_id' => $outlet->id,
            'code' => 'VC-'.Str::upper(Str::random(10)),
            'name' => 'Voucher',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 1000,
            'minimum_order' => 0,
            'is_active' => true,
            'is_used' => false,
        ]);
    }

    private function makeCampaign(Outlet $outlet): CustomerCampaign
    {
        return CustomerCampaign::create([
            'name' => 'Campaign '.Str::upper(Str::random(5)),
            'outlet_id' => $outlet->id,
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'status' => CustomerCampaign::STATUS_DRAFT,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'message_template' => 'Hello',
        ]);
    }
}
