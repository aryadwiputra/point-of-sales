<?php

namespace Tests\Feature\Authorization;

use App\Models\BankAccount;
use App\Models\CashierShift;
use App\Models\Outlet;
use App\Models\Payable;
use App\Models\PurchaseOrder;
use App\Models\Receivable;
use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ObjectAccessRegressionTest extends TestCase
{
    use RefreshDatabase;

    private Outlet $allowedOutlet;

    private Outlet $blockedOutlet;

    private Warehouse $allowedWarehouse;

    private Warehouse $blockedWarehouse;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->allowedOutlet = $this->makeOutlet('AAA');
        $this->blockedOutlet = $this->makeOutlet('BBB');
        $this->allowedWarehouse = $this->makeWarehouse($this->allowedOutlet, 'WH-AAA');
        $this->blockedWarehouse = $this->makeWarehouse($this->blockedOutlet, 'WH-BBB');
    }

    public function test_cashier_cannot_print_another_outlet_transaction(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['transactions-access']);
        $transaction = $this->makeTransaction($this->blockedWarehouse, $user);

        $this->actingAs($user)
            ->get(route('transactions.print', $transaction->invoice))
            ->assertNotFound();
    }

    public function test_cashier_cannot_view_another_outlet_sales_return(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['sales-returns-access']);
        $transaction = $this->makeTransaction($this->blockedWarehouse, $user);
        $salesReturn = $this->makeSalesReturn($transaction, $user, $this->blockedWarehouse);

        $this->actingAs($user)
            ->get(route('sales-returns.show', $salesReturn))
            ->assertNotFound();
    }

    public function test_cashier_cannot_view_another_outlet_receivable(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['receivables-access']);
        $transaction = $this->makeTransaction($this->blockedWarehouse, $user);
        $receivable = $this->makeReceivable($transaction);

        $this->actingAs($user)
            ->get(route('receivables.show', $receivable))
            ->assertNotFound();
    }

    public function test_cashier_cannot_view_another_outlet_payable(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['payables-access']);
        $order = $this->makePurchaseOrder($this->blockedWarehouse);
        $payable = $this->makePayable($order);

        $this->actingAs($user)
            ->get(route('payables.show', $payable))
            ->assertNotFound();
    }

    public function test_cashier_cannot_edit_another_outlet_bank_account(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['payment-settings-update']);
        $account = BankAccount::create([
            'outlet_id' => $this->blockedOutlet->id,
            'bank_name' => 'BCA',
            'account_number' => '222',
            'account_name' => 'Blocked Outlet',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->actingAs($user)
            ->get(route('settings.bank-accounts.edit', $account))
            ->assertNotFound();
    }

    public function test_cashier_cannot_view_another_cashiers_shift(): void
    {
        $user = $this->makeUser($this->allowedOutlet, ['cashier-shifts-access']);
        $other = $this->makeUser($this->blockedOutlet);
        $shift = $this->makeShift($other, $this->blockedWarehouse);

        $this->actingAs($user)
            ->get(route('cashier-shifts.show', $shift))
            ->assertNotFound();
    }

    public function test_force_close_cashier_cannot_view_shift_from_another_outlet(): void
    {
        $user = $this->makeUser($this->allowedOutlet, [
            'cashier-shifts-access',
            'cashier-shifts-force-close',
        ]);
        $other = $this->makeUser($this->blockedOutlet);
        $shift = $this->makeShift($other, $this->blockedWarehouse);

        $this->actingAs($user)
            ->get(route('cashier-shifts.show', $shift))
            ->assertNotFound();
    }

    private function makeUser(Outlet $outlet, array $permissions = []): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->outlets()->attach($outlet->id, ['is_default' => true]);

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

    private function makePurchaseOrder(Warehouse $warehouse): PurchaseOrder
    {
        return PurchaseOrder::create([
            'warehouse_id' => $warehouse->id,
            'document_number' => 'PO-'.Str::upper(Str::random(10)),
            'status' => 'draft',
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

    private function makeShift(User $user, Warehouse $warehouse): CashierShift
    {
        return CashierShift::create([
            'user_id' => $user->id,
            'warehouse_id' => $warehouse->id,
            'opened_by' => $user->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'expected_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);
    }
}
