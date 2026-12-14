<?php

namespace Tests\Feature\Finance;

use App\Enums\PaymentApprovalStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Payable;
use App\Models\PayablePayment;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Setting;
use App\Models\Supplier;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentIntegrityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);
    }

    private function makeCustomer(): Customer
    {
        return Customer::create([
            'name' => 'Customer Tagihan',
            'no_telp' => '628111000001',
            'address' => 'Jl. Test',
        ]);
    }

    private function makeSupplier(): Supplier
    {
        return Supplier::create([
            'name' => 'Supplier Tagihan',
            'phone' => '081234567890',
            'email' => 'supplier@test.com',
        ]);
    }

    private function makeReceivable(float $total = 100000): Receivable
    {
        return Receivable::create([
            'customer_id' => $this->makeCustomer()->id,
            'invoice' => 'RCV-'.uniqid(),
            'total' => $total,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function makePayable(float $total = 100000): Payable
    {
        return Payable::create([
            'supplier_id' => $this->makeSupplier()->id,
            'document_number' => 'INV-'.uniqid(),
            'total' => $total,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function payReceivablePayload(float $amount): array
    {
        return [
            'amount' => $amount,
            'paid_at' => now()->toDateString(),
            'method' => 'cash',
            'note' => 'Bayar piutang',
        ];
    }

    private function payPayablePayload(float $amount): array
    {
        return [
            'amount' => $amount,
            'paid_at' => now()->toDateString(),
            'method' => 'cash',
            'note' => 'Bayar hutang',
        ];
    }

    public function test_receivable_payment_below_threshold_applies_immediately(): void
    {
        Setting::set('receivable_payment_approval_threshold', '500000');

        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(40000))
            ->assertSessionHas('success');

        $payment = ReceivablePayment::latest('id')->first();
        $this->assertSame(PaymentApprovalStatus::Approved->value, $payment->approval_status->value);
        $this->assertEquals(40000, $receivable->fresh()->paid);
    }

    public function test_receivable_payment_above_threshold_stays_pending_and_does_not_touch_balance(): void
    {
        Setting::set('receivable_payment_approval_threshold', '50000');

        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(80000))
            ->assertSessionHas('success');

        $payment = ReceivablePayment::latest('id')->first();
        $this->assertSame(PaymentApprovalStatus::Pending->value, $payment->approval_status->value);

        $receivable = $receivable->fresh();
        $this->assertEquals(0, $receivable->paid);
        $this->assertSame(PaymentStatus::Unpaid, $receivable->status);
    }

    public function test_approving_pending_payment_applies_it_to_the_balance(): void
    {
        Setting::set('receivable_payment_approval_threshold', '50000');

        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(60000));

        $payment = ReceivablePayment::latest('id')->first();
        $this->post(route('receivable-approvals.approve', $payment), ['notes' => 'Cek bukti transfer'])
            ->assertSessionHas('success');

        $payment = $payment->fresh();
        $this->assertSame(PaymentApprovalStatus::Approved->value, $payment->approval_status->value);
        $this->assertNotNull($payment->approved_by);
        $this->assertNotNull($payment->approved_at);

        $receivable = $receivable->fresh();
        $this->assertEquals(60000, $receivable->paid);
        $this->assertSame(PaymentStatus::Partial, $receivable->status);
    }

    public function test_denying_pending_payment_leaves_balance_untouched(): void
    {
        Setting::set('receivable_payment_approval_threshold', '50000');

        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(60000));

        $payment = ReceivablePayment::latest('id')->first();
        $this->post(route('receivable-approvals.deny', $payment), ['notes' => 'Bukti tidak jelas'])
            ->assertSessionHas('success');

        $payment = $payment->fresh();
        $this->assertSame(PaymentApprovalStatus::Denied->value, $payment->approval_status->value);

        $receivable = $receivable->fresh();
        $this->assertEquals(0, $receivable->paid);
        $this->assertSame(PaymentStatus::Unpaid, $receivable->status);
    }

    public function test_pending_list_only_shows_pending_payments_for_actor_outlets(): void
    {
        Setting::set('receivable_payment_approval_threshold', '50000');

        $receivable = $this->makeReceivable(100000);
        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(60000));

        $response = $this->get(route('receivable-approvals.pending'));
        $response->assertOk();

        $payments = $response->viewData('page')['props']['pendingPayments'];
        $this->assertCount(1, $payments);
        $this->assertSame($receivable->invoice, $payments[0]['invoice']);
        $this->assertEquals(60000, $payments[0]['amount']);
    }

    public function test_receivable_overpay_rejected(): void
    {
        $receivable = $this->makeReceivable(100000);

        $this->from(route('receivables.show', $receivable))
            ->post(route('receivables.pay', $receivable), $this->payReceivablePayload(150000))
            ->assertSessionHasErrors('amount');

        $this->assertEquals(0, ReceivablePayment::count());
        $this->assertEquals(0, $receivable->fresh()->paid);
        $this->assertEquals(PaymentStatus::Unpaid, $receivable->fresh()->status);
    }

    public function test_receivable_exact_pay_marks_paid(): void
    {
        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(100000))
            ->assertRedirect(route('receivables.show', $receivable))
            ->assertSessionHas('success');

        $receivable = $receivable->fresh();
        $this->assertEquals(100000, $receivable->paid);
        $this->assertEquals(PaymentStatus::Paid, $receivable->status);
        $this->assertDatabaseHas('receivable_payments', [
            'receivable_id' => $receivable->id,
            'amount' => 100000,
        ]);
    }

    public function test_receivable_partial_pay_sets_partial_status(): void
    {
        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(40000))
            ->assertSessionHas('success');

        $receivable = $receivable->fresh();
        $this->assertEquals(40000, $receivable->paid);
        $this->assertEquals(PaymentStatus::Partial, $receivable->status);
    }

    public function test_receivable_second_pay_cannot_exceed_remaining(): void
    {
        $receivable = $this->makeReceivable(100000);

        $this->post(route('receivables.pay', $receivable), $this->payReceivablePayload(70000))
            ->assertSessionHas('success');

        $this->from(route('receivables.show', $receivable))
            ->post(route('receivables.pay', $receivable), $this->payReceivablePayload(50000))
            ->assertSessionHasErrors('amount');

        $receivable = $receivable->fresh();
        $this->assertEquals(70000, $receivable->paid);
        $this->assertEquals(PaymentStatus::Partial, $receivable->status);
        $this->assertEquals(1, ReceivablePayment::count());
    }

    public function test_payable_overpay_rejected(): void
    {
        $payable = $this->makePayable(100000);

        $this->from(route('payables.show', $payable))
            ->post(route('payables.pay', $payable), $this->payPayablePayload(120000))
            ->assertSessionHasErrors('amount');

        $this->assertEquals(0, PayablePayment::count());
        $this->assertEquals(0, $payable->fresh()->paid);
        $this->assertEquals('unpaid', $payable->fresh()->status->value);
    }

    public function test_payable_exact_pay_marks_paid(): void
    {
        $payable = $this->makePayable(100000);

        $this->post(route('payables.pay', $payable), $this->payPayablePayload(100000))
            ->assertRedirect(route('payables.show', $payable))
            ->assertSessionHas('success');

        $payable = $payable->fresh();
        $this->assertEquals(100000, $payable->paid);
        $this->assertEquals('paid', $payable->status->value);
        $this->assertDatabaseHas('payable_payments', [
            'payable_id' => $payable->id,
            'amount' => 100000,
        ]);
    }

    public function test_payable_partial_pay_sets_partial_status(): void
    {
        $payable = $this->makePayable(100000);

        $this->post(route('payables.pay', $payable), $this->payPayablePayload(25000))
            ->assertSessionHas('success');

        $payable = $payable->fresh();
        $this->assertEquals(25000, $payable->paid);
        $this->assertEquals('partial', $payable->status->value);
    }

    public function test_payable_second_pay_cannot_exceed_remaining(): void
    {
        $payable = $this->makePayable(100000);

        $this->post(route('payables.pay', $payable), $this->payPayablePayload(80000))
            ->assertSessionHas('success');

        $this->from(route('payables.show', $payable))
            ->post(route('payables.pay', $payable), $this->payPayablePayload(30000))
            ->assertSessionHasErrors('amount');

        $payable = $payable->fresh();
        $this->assertEquals(80000, $payable->paid);
        $this->assertEquals('partial', $payable->status->value);
        $this->assertEquals(1, PayablePayment::count());
    }
}
