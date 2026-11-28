<?php

namespace Tests\Feature\Finance;

use App\Models\BankAccount;
use App\Models\Customer;
use App\Models\Payable;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Supplier;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Customer $customer;

    private Supplier $supplier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->withSession($this->recentlyConfirmedSession());

        $this->customer = Customer::create([
            'name' => 'Customer Validasi',
            'no_telp' => '628111000001',
            'address' => 'Jl. Validasi',
        ]);

        $this->supplier = Supplier::create([
            'name' => 'Supplier Validasi',
        ]);
    }

    private function makeReceivable(): Receivable
    {
        return Receivable::create([
            'customer_id' => $this->customer->id,
            'invoice' => 'RCV-'.uniqid(),
            'total' => 100000,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function makePayable(): Payable
    {
        return Payable::create([
            'supplier_id' => $this->supplier->id,
            'document_number' => 'INV-'.uniqid(),
            'total' => 100000,
            'paid' => 0,
            'due_date' => now()->addDays(7),
            'status' => 'unpaid',
        ]);
    }

    private function apiAsAdmin(): void
    {
        Sanctum::actingAs($this->admin, ['*']);
        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])->assertOk();
    }

    public function test_web_receivable_pay_requires_fields(): void
    {
        $receivable = $this->makeReceivable();

        $this->actingAs($this->admin)
            ->from(route('receivables.show', $receivable))
            ->post(route('receivables.pay', $receivable), [])
            ->assertSessionHasErrors(['amount', 'paid_at', 'method']);

        $this->assertSame(0, ReceivablePayment::count());
    }

    public function test_web_receivable_customer_statement_requires_customer(): void
    {
        $this->actingAs($this->admin)
            ->get(route('receivables.customer-statement'))
            ->assertSessionHasErrors('customer_id');
    }

    public function test_web_receivable_collection_notes_rejects_oversized_note(): void
    {
        $receivable = $this->makeReceivable();

        $this->actingAs($this->admin)
            ->patch(route('receivables.collection-notes', $receivable), [
                'collection_notes' => str_repeat('a', 2001),
            ])
            ->assertSessionHasErrors('collection_notes');
    }

    public function test_web_payable_store_requires_total(): void
    {
        $this->actingAs($this->admin)
            ->post(route('payables.store'), [])
            ->assertSessionHasErrors('total');
    }

    public function test_web_payable_supplier_statement_requires_supplier(): void
    {
        $this->actingAs($this->admin)
            ->get(route('payables.supplier-statement'))
            ->assertSessionHasErrors('supplier_id');
    }

    public function test_web_payable_pay_requires_fields(): void
    {
        $payable = $this->makePayable();

        $this->actingAs($this->admin)
            ->from(route('payables.show', $payable))
            ->post(route('payables.pay', $payable), [])
            ->assertSessionHasErrors(['amount', 'paid_at', 'method']);
    }

    public function test_web_bank_account_store_requires_fields(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->post(route('settings.bank-accounts.store'), [])
            ->assertSessionHasErrors(['bank_name', 'account_number', 'account_name']);
    }

    public function test_web_bank_account_update_requires_fields(): void
    {
        $account = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '123',
            'account_name' => 'Toko',
        ]);

        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->put(route('settings.bank-accounts.update', $account), [])
            ->assertSessionHasErrors(['bank_name', 'account_number', 'account_name']);
    }

    public function test_web_bank_account_reorder_requires_order(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->post(route('settings.bank-accounts.order'), [])
            ->assertSessionHasErrors('order');
    }

    public function test_web_bank_account_logo_must_be_image(): void
    {
        $this->withSession($this->recentlyConfirmedSession())
            ->actingAs($this->admin)
            ->post(route('settings.bank-accounts.store'), [
                'bank_name' => 'BCA',
                'account_number' => '123',
                'account_name' => 'Toko',
                'logo' => UploadedFile::fake()->create('logo.pdf', 10, 'application/pdf'),
            ])
            ->assertSessionHasErrors('logo');
    }

    public function test_api_receivable_pay_requires_fields(): void
    {
        $receivable = $this->makeReceivable();

        $this->apiAsAdmin();

        $this->postJson("/api/v1/receivables/{$receivable->id}/pay", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount', 'paid_at', 'method']);
    }

    public function test_api_receivable_customer_statement_requires_customer(): void
    {
        $this->apiAsAdmin();

        $this->getJson('/api/v1/receivables/customer-statement')
            ->assertStatus(422)
            ->assertJsonValidationErrors('customer_id');
    }

    public function test_api_receivable_collection_notes_rejects_oversized_note(): void
    {
        $receivable = $this->makeReceivable();

        $this->apiAsAdmin();

        $this->patchJson("/api/v1/receivables/{$receivable->id}/collection-notes", [
            'collection_notes' => str_repeat('a', 2001),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('collection_notes');
    }

    public function test_api_payable_store_requires_total(): void
    {
        $this->apiAsAdmin();

        $this->postJson('/api/v1/payables', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('total');
    }

    public function test_api_payable_supplier_statement_requires_supplier(): void
    {
        $this->apiAsAdmin();

        $this->getJson('/api/v1/payables/supplier-statement')
            ->assertStatus(422)
            ->assertJsonValidationErrors('supplier_id');
    }

    public function test_api_payable_pay_requires_fields(): void
    {
        $payable = $this->makePayable();

        $this->apiAsAdmin();

        $this->postJson("/api/v1/payables/{$payable->id}/pay", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount', 'paid_at', 'method']);
    }

    public function test_api_bank_account_store_requires_fields(): void
    {
        $this->apiAsAdmin();

        $this->postJson('/api/v1/settings/bank-accounts', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['bank_name', 'account_number', 'account_name']);
    }

    public function test_api_bank_account_update_requires_fields(): void
    {
        $account = BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '123',
            'account_name' => 'Toko',
        ]);

        $this->apiAsAdmin();

        $this->putJson("/api/v1/settings/bank-accounts/{$account->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['bank_name', 'account_number', 'account_name']);
    }

    public function test_api_bank_account_reorder_requires_order(): void
    {
        $this->apiAsAdmin();

        $this->postJson('/api/v1/settings/bank-accounts/order', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('order');
    }

    public function test_api_bank_account_logo_must_be_image(): void
    {
        $this->apiAsAdmin();

        $this->postJson('/api/v1/settings/bank-accounts', [
            'bank_name' => 'BCA',
            'account_number' => '123',
            'account_name' => 'Toko',
            'logo' => UploadedFile::fake()->create('logo.pdf', 10, 'application/pdf'),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('logo');
    }
}
