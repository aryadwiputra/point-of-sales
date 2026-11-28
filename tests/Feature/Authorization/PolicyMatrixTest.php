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
use App\Models\SalesReturn;
use App\Models\StockOpname;
use App\Models\SupplierReturn;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Tests\TestCase;

class PolicyMatrixTest extends TestCase
{
    use RefreshDatabase;

    private User $superAdmin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->superAdmin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->superAdmin->markEmailAsVerified();
    }

    public function test_transaction_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $allowedTransaction = $this->makeTransaction($warehouseA, $allowed);
        $deniedTransaction = $this->makeTransaction($warehouseB, $denied);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $allowedTransaction));
        $this->assertTrue($this->allows($allowed, 'view', $allowedTransaction));
        $this->assertFalse($this->allows($allowed, 'view', $deniedTransaction));
        $this->assertFalse($this->allows($denied, 'view', $allowedTransaction));
        $this->assertTrue($this->allows($this->superAdmin, 'print', $allowedTransaction));
        $this->assertTrue($this->allows($allowed, 'refund', $allowedTransaction));
        Auth::logout();
        $this->assertFalse(Gate::allows('view', $allowedTransaction));
    }

    public function test_sales_return_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $cashier = $this->makeUser($outletA);
        $colleague = $this->makeUser($outletA);
        $outsider = $this->makeUser($outletB);

        $transaction = $this->makeTransaction($warehouseA, $cashier);
        $salesReturn = $this->makeSalesReturn($transaction, $cashier, $warehouseA);

        $otherTransaction = $this->makeTransaction($warehouseB, $outsider);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $salesReturn));
        $this->assertTrue($this->allows($cashier, 'view', $salesReturn));
        $this->assertFalse($this->allows($colleague, 'view', $salesReturn));
        $this->assertFalse($this->allows($outsider, 'view', $salesReturn));
        $this->assertTrue($this->allows($cashier, 'update', $salesReturn));
        $this->assertTrue($this->allows($cashier, 'complete', $salesReturn));
        $this->assertTrue($this->allows($cashier, 'create', [SalesReturn::class, $transaction]));
        $this->assertFalse($this->allows($colleague, 'create', [SalesReturn::class, $transaction]));
        $this->assertFalse($this->allows($cashier, 'create', [SalesReturn::class, $otherTransaction]));
        Auth::logout();
        $this->assertFalse(Gate::allows('view', $salesReturn));
    }

    public function test_outlet_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $outletA));
        $this->assertTrue($this->allows($this->superAdmin, 'update', $outletA));
        $this->assertTrue($this->allows($this->superAdmin, 'delete', $outletA));
        $this->assertTrue($this->allows($allowed, 'view', $outletA));
        $this->assertTrue($this->allows($allowed, 'update', $outletA));
        $this->assertTrue($this->allows($allowed, 'delete', $outletA));
        $this->assertFalse($this->allows($denied, 'view', $outletA));
        $this->assertFalse($this->allows($denied, 'update', $outletA));
        $this->assertFalse($this->allows($denied, 'delete', $outletA));
    }

    public function test_purchase_order_policy_matrix(): void
    {
        [$orderA, $orderB, $allowed, $denied] = $this->purchasingFixtures();

        $this->assertTrue($this->allows($this->superAdmin, 'view', $orderA));
        $this->assertTrue($this->allows($allowed, 'view', $orderA));
        $this->assertTrue($this->allows($allowed, 'update', $orderA));
        $this->assertTrue($this->allows($allowed, 'delete', $orderA));
        $this->assertTrue($this->allows($allowed, 'receive', $orderA));
        $this->assertFalse($this->allows($denied, 'view', $orderA));
        $this->assertFalse($this->allows($denied, 'receive', $orderA));
        $this->assertFalse($this->allows($allowed, 'view', $orderB));
    }

    public function test_supplier_return_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $returnA = $this->makeSupplierReturn($warehouseA);
        $returnB = $this->makeSupplierReturn($warehouseB);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $returnA));
        $this->assertTrue($this->allows($allowed, 'view', $returnA));
        $this->assertTrue($this->allows($allowed, 'update', $returnA));
        $this->assertTrue($this->allows($allowed, 'delete', $returnA));
        $this->assertFalse($this->allows($denied, 'view', $returnA));
        $this->assertFalse($this->allows($allowed, 'view', $returnB));
    }

    public function test_receivable_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $receivableA = $this->makeReceivable($this->makeTransaction($warehouseA, $allowed));
        $receivableB = $this->makeReceivable($this->makeTransaction($warehouseB, $denied));

        $this->assertTrue($this->allows($this->superAdmin, 'view', $receivableA));
        $this->assertTrue($this->allows($allowed, 'view', $receivableA));
        $this->assertTrue($this->allows($allowed, 'pay', $receivableA));
        $this->assertFalse($this->allows($denied, 'view', $receivableA));
        $this->assertFalse($this->allows($allowed, 'pay', $receivableB));
    }

    public function test_payable_policy_matrix(): void
    {
        [$orderA, $orderB, $allowed, $denied] = $this->purchasingFixtures();

        $payableA = $this->makePayable($orderA);
        $payableB = $this->makePayable($orderB);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $payableA));
        $this->assertTrue($this->allows($allowed, 'view', $payableA));
        $this->assertTrue($this->allows($allowed, 'pay', $payableA));
        $this->assertFalse($this->allows($denied, 'view', $payableA));
        $this->assertFalse($this->allows($allowed, 'pay', $payableB));
    }

    public function test_bank_account_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser();
        $otherOutletUser = $this->makeUser($outletB);

        $accountA = BankAccount::create([
            'outlet_id' => $outletA->id,
            'bank_name' => 'BCA',
            'account_number' => '111',
            'account_name' => 'Outlet A',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $accountA));
        $this->assertTrue($this->allows($this->superAdmin, 'update', $accountA));
        $this->assertTrue($this->allows($this->superAdmin, 'delete', $accountA));
        $this->assertTrue($this->allows($allowed, 'view', $accountA));
        $this->assertTrue($this->allows($allowed, 'update', $accountA));
        $this->assertFalse($this->allows($otherOutletUser, 'view', $accountA));
        $this->assertFalse($this->allows($denied, 'view', $accountA));
    }

    public function test_cashier_shift_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $cashier = $this->makeUser($outletA);
        $colleague = $this->makeUser($outletA);
        $outsider = $this->makeUser($outletB);

        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'warehouse_id' => $warehouseA->id,
            'opened_by' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'expected_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $outsiderShift = CashierShift::create([
            'user_id' => $outsider->id,
            'warehouse_id' => $warehouseB->id,
            'opened_by' => $outsider->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'expected_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $shift));
        $this->assertTrue($this->allows($cashier, 'view', $shift));
        $this->assertTrue($this->allows($cashier, 'close', $shift));
        $this->assertTrue($this->allows($cashier, 'cashMovement', $shift));
        $this->assertFalse($this->allows($colleague, 'view', $shift));
        $this->assertFalse($this->allows($outsider, 'view', $shift));
        $this->assertFalse($this->allows($cashier, 'view', $outsiderShift));

        $colleague->givePermissionTo('cashier-shifts-force-close');
        $this->assertTrue($this->allows($colleague, 'view', $shift));
        $this->assertTrue($this->allows($colleague, 'close', $shift));
        $this->assertFalse($this->allows($colleague, 'view', $outsiderShift));
    }

    public function test_pricing_rule_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $ruleA = $this->makePricingRule($outletA);
        $globalRule = $this->makePricingRule(null);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $ruleA));
        $this->assertTrue($this->allows($allowed, 'view', $ruleA));
        $this->assertTrue($this->allows($allowed, 'update', $ruleA));
        $this->assertTrue($this->allows($allowed, 'delete', $ruleA));
        $this->assertFalse($this->allows($denied, 'view', $ruleA));
        $this->assertTrue($this->allows($denied, 'view', $globalRule));
    }

    public function test_price_list_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $listA = $this->makePriceList($outletA);
        $globalList = $this->makePriceList(null);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $listA));
        $this->assertTrue($this->allows($allowed, 'view', $listA));
        $this->assertTrue($this->allows($allowed, 'update', $listA));
        $this->assertTrue($this->allows($allowed, 'delete', $listA));
        $this->assertFalse($this->allows($denied, 'view', $listA));
        $this->assertTrue($this->allows($denied, 'view', $globalList));
    }

    public function test_customer_voucher_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $voucherA = $this->makeVoucher($outletA);
        $globalVoucher = $this->makeVoucher(null);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $voucherA));
        $this->assertTrue($this->allows($allowed, 'view', $voucherA));
        $this->assertTrue($this->allows($allowed, 'update', $voucherA));
        $this->assertTrue($this->allows($allowed, 'delete', $voucherA));
        $this->assertFalse($this->allows($denied, 'view', $voucherA));
        $this->assertTrue($this->allows($denied, 'view', $globalVoucher));
    }

    public function test_customer_campaign_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $campaignA = $this->makeCampaign($outletA);
        $globalCampaign = $this->makeCampaign(null);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $campaignA));
        $this->assertTrue($this->allows($allowed, 'view', $campaignA));
        $this->assertTrue($this->allows($allowed, 'update', $campaignA));
        $this->assertTrue($this->allows($allowed, 'delete', $campaignA));
        $this->assertFalse($this->allows($denied, 'view', $campaignA));
        $this->assertTrue($this->allows($denied, 'view', $globalCampaign));
    }

    public function test_stock_opname_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $opnameA = $this->makeStockOpname($warehouseA);
        $opnameB = $this->makeStockOpname($warehouseB);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $opnameA));
        $this->assertTrue($this->allows($allowed, 'view', $opnameA));
        $this->assertTrue($this->allows($allowed, 'update', $opnameA));
        $this->assertTrue($this->allows($allowed, 'finalize', $opnameA));
        $this->assertFalse($this->allows($denied, 'view', $opnameA));
        $this->assertFalse($this->allows($allowed, 'finalize', $opnameB));
    }

    public function test_product_policy_is_permission_based(): void
    {
        $product = $this->makeProduct();
        $allowed = $this->makeUser(permissions: ['products-access', 'products-create', 'products-edit', 'products-delete']);
        $viewer = $this->makeUser(permissions: ['products-access']);
        $denied = $this->makeUser();

        $this->assertTrue($this->allows($this->superAdmin, 'viewAny', Product::class));
        $this->assertTrue($this->allows($this->superAdmin, 'create', Product::class));
        $this->assertTrue($this->allows($allowed, 'viewAny', Product::class));
        $this->assertTrue($this->allows($allowed, 'view', $product));
        $this->assertTrue($this->allows($allowed, 'create', Product::class));
        $this->assertTrue($this->allows($allowed, 'update', $product));
        $this->assertTrue($this->allows($allowed, 'delete', $product));
        $this->assertFalse($this->allows($viewer, 'create', Product::class));
        $this->assertFalse($this->allows($viewer, 'update', $product));
        $this->assertFalse($this->allows($denied, 'viewAny', Product::class));
        $this->assertFalse($this->allows($denied, 'view', $product));
    }

    public function test_user_policy_is_permission_based(): void
    {
        $target = $this->makeUser();
        $allowed = $this->makeUser(permissions: ['users-access', 'users-create', 'users-update', 'users-delete']);
        $viewer = $this->makeUser(permissions: ['users-access']);
        $denied = $this->makeUser();

        $this->assertTrue($this->allows($this->superAdmin, 'viewAny', User::class));
        $this->assertTrue($this->allows($this->superAdmin, 'delete', $target));
        $this->assertTrue($this->allows($allowed, 'viewAny', User::class));
        $this->assertTrue($this->allows($allowed, 'view', $target));
        $this->assertTrue($this->allows($allowed, 'create', User::class));
        $this->assertTrue($this->allows($allowed, 'update', $target));
        $this->assertTrue($this->allows($allowed, 'delete', $target));
        $this->assertFalse($this->allows($viewer, 'create', User::class));
        $this->assertFalse($this->allows($viewer, 'delete', $target));
        $this->assertFalse($this->allows($denied, 'viewAny', User::class));
    }

    public function test_dine_area_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);
        $area = DineArea::create(['name' => 'Area A', 'outlet_id' => $outletA->id, 'is_active' => true]);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $area));
        $this->assertTrue($this->allows($allowed, 'view', $area));
        $this->assertTrue($this->allows($allowed, 'update', $area));
        $this->assertTrue($this->allows($allowed, 'delete', $area));
        $this->assertFalse($this->allows($denied, 'view', $area));
    }

    public function test_dine_table_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);
        $area = DineArea::create(['name' => 'Area A', 'outlet_id' => $outletA->id, 'is_active' => true]);
        $table = DiningTable::create(['dine_area_id' => $area->id, 'name' => 'Table A']);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $table));
        $this->assertTrue($this->allows($allowed, 'view', $table));
        $this->assertTrue($this->allows($allowed, 'update', $table));
        $this->assertTrue($this->allows($allowed, 'delete', $table));
        $this->assertFalse($this->allows($denied, 'view', $table));
    }

    public function test_dine_session_and_bill_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);
        $area = DineArea::create(['name' => 'Area A', 'outlet_id' => $outletA->id, 'is_active' => true]);
        $table = DiningTable::create(['dine_area_id' => $area->id, 'name' => 'Table A']);
        $session = DineSession::create([
            'dine_table_id' => $table->id,
            'status' => DineSession::STATUS_OPEN,
            'opened_by' => $allowed->id,
            'opened_at' => now(),
        ]);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $session));
        $this->assertTrue($this->allows($allowed, 'view', $session));
        $this->assertTrue($this->allows($allowed, 'close', $session));
        $this->assertFalse($this->allows($denied, 'view', $session));

        $this->assertTrue($this->allows($this->superAdmin, 'view', $bill));
        $this->assertTrue($this->allows($allowed, 'view', $bill));
        $this->assertTrue($this->allows($allowed, 'settle', $bill));
        $this->assertFalse($this->allows($denied, 'view', $bill));
    }

    public function test_dine_order_policy_matrix(): void
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);
        $legacy = $this->makeUser();
        $area = DineArea::create(['name' => 'Area A', 'outlet_id' => $outletA->id, 'is_active' => true]);
        $table = DiningTable::create(['dine_area_id' => $area->id, 'name' => 'Table A']);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'status' => DineOrder::STATUS_SUBMITTED,
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'submitted_at' => now(),
        ]);

        $this->assertTrue($this->allows($this->superAdmin, 'view', $order));
        $this->assertTrue($this->allows($allowed, 'view', $order));
        $this->assertTrue($this->allows($allowed, 'process', $order));
        $this->assertFalse($this->allows($denied, 'view', $order));
        $this->assertTrue($this->allows($legacy, 'view', $order));
    }

    private function allows(User $user, string $ability, mixed $arguments): bool
    {
        $this->actingAs($user);

        return Gate::forUser($user)->allows($ability, $arguments);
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

    private function makeUser(?Outlet $outlet = null, array $permissions = []): User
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

    private function makeTransaction(Warehouse $warehouse, User $cashier): Transaction
    {
        return Transaction::create([
            'cashier_id' => $cashier->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => 'INV-'.Str::upper(Str::random(10)),
            'cash' => 1000,
            'change' => 0,
            'discount' => 0,
            'shipping_cost' => 0,
            'grand_total' => 1000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);
    }

    private function makeSalesReturn(Transaction $transaction, User $cashier, Warehouse $warehouse): SalesReturn
    {
        return SalesReturn::create([
            'code' => 'SR-'.Str::upper(Str::random(10)),
            'transaction_id' => $transaction->id,
            'warehouse_id' => $warehouse->id,
            'cashier_id' => $cashier->id,
            'status' => 'draft',
            'return_type' => 'refund_cash',
            'refund_amount' => 0,
            'credited_amount' => 0,
            'total_return_amount' => 0,
        ]);
    }

    private function makeSupplierReturn(Warehouse $warehouse): SupplierReturn
    {
        return SupplierReturn::create([
            'warehouse_id' => $warehouse->id,
            'document_number' => 'SR-'.Str::upper(Str::random(10)),
            'status' => 'draft',
        ]);
    }

    private function makeReceivable(Transaction $transaction): Receivable
    {
        return Receivable::create([
            'transaction_id' => $transaction->id,
            'invoice' => $transaction->invoice,
            'total' => 1000,
            'paid' => 0,
            'status' => 'unpaid',
        ]);
    }

    private function makePayable(PurchaseOrder $order): Payable
    {
        return Payable::create([
            'purchase_order_id' => $order->id,
            'document_number' => 'PY-'.Str::upper(Str::random(10)),
            'total' => 1000,
            'paid' => 0,
            'status' => 'unpaid',
        ]);
    }

    private function makePricingRule(?Outlet $outlet): PricingRule
    {
        return PricingRule::create([
            'name' => 'Rule '.Str::upper(Str::random(5)),
            'outlet_id' => $outlet?->id,
            'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
            'is_active' => true,
            'priority' => 0,
            'target_type' => PricingRule::TARGET_ALL,
            'customer_scope' => PricingRule::SCOPE_ALL,
            'discount_type' => PricingRule::TYPE_PERCENTAGE,
            'discount_value' => 10,
        ]);
    }

    private function makePriceList(?Outlet $outlet): PriceList
    {
        return PriceList::create([
            'name' => 'List '.Str::upper(Str::random(5)),
            'slug' => 'list-'.Str::lower(Str::random(10)),
            'outlet_id' => $outlet?->id,
            'customer_scope' => 'all',
            'is_active' => true,
            'priority' => 0,
        ]);
    }

    private function makeVoucher(?Outlet $outlet): CustomerVoucher
    {
        $customer = Customer::create([
            'name' => 'Customer '.Str::upper(Str::random(5)),
            'no_telp' => '08123456789',
            'address' => 'Address',
        ]);

        return CustomerVoucher::create([
            'customer_id' => $customer->id,
            'outlet_id' => $outlet?->id,
            'code' => 'VC-'.Str::upper(Str::random(10)),
            'name' => 'Voucher',
            'discount_type' => CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 1000,
            'minimum_order' => 0,
            'is_active' => true,
            'is_used' => false,
        ]);
    }

    private function makeCampaign(?Outlet $outlet): CustomerCampaign
    {
        return CustomerCampaign::create([
            'name' => 'Campaign '.Str::upper(Str::random(5)),
            'outlet_id' => $outlet?->id,
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'status' => CustomerCampaign::STATUS_DRAFT,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'message_template' => 'Hello',
        ]);
    }

    private function makeStockOpname(Warehouse $warehouse): StockOpname
    {
        return StockOpname::create([
            'code' => 'SO-'.Str::upper(Str::random(10)),
            'warehouse_id' => $warehouse->id,
            'status' => 'draft',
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

    private function purchasingFixtures(): array
    {
        $outletA = $this->makeOutlet('AAA');
        $outletB = $this->makeOutlet('BBB');
        $warehouseA = $this->makeWarehouse($outletA, 'WH-AAA');
        $warehouseB = $this->makeWarehouse($outletB, 'WH-BBB');
        $allowed = $this->makeUser($outletA);
        $denied = $this->makeUser($outletB);

        $orderA = PurchaseOrder::create([
            'warehouse_id' => $warehouseA->id,
            'document_number' => 'PO-'.Str::upper(Str::random(10)),
            'status' => 'draft',
        ]);
        $orderB = PurchaseOrder::create([
            'warehouse_id' => $warehouseB->id,
            'document_number' => 'PO-'.Str::upper(Str::random(10)),
            'status' => 'draft',
        ]);

        return [$orderA, $orderB, $allowed, $denied];
    }
}
