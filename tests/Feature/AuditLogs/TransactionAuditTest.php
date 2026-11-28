<?php

namespace Tests\Feature\AuditLogs;

use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_records_transaction_completed_audit(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();

        $category = Category::create([
            'name' => 'Kategori Audit',
            'image' => 'categories/audit.jpg',
            'description' => 'Kategori audit',
        ]);

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $product = Product::create([
            'title' => 'Produk Audit',
            'sku' => 'SKU-AUD-'.uniqid(),
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/audit.jpg',
            'barcode' => 'BC-AUD-'.uniqid(),
            'description' => 'Produk audit',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 10]);

        app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);
        $this->actingAs($cashier);

        $this->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => 10000,
            'qty' => 1,
        ]);

        $result = app(CheckoutService::class)->execute(new CheckoutContext(
            userId: $cashier->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 0,
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: null,
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 10000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        ));

        $audit = AuditLog::query()
            ->where('event', 'transaction.completed')
            ->where('auditable_type', $result->transaction->getMorphClass())
            ->where('auditable_id', $result->transaction->id)
            ->first();

        $this->assertNotNull($audit);
        $this->assertSame('transactions', $audit->module);
        $this->assertSame($cashier->id, $audit->user_id);
        $this->assertSame($result->transaction->invoice, $audit->after['invoice']);
        $this->assertSame(10000, $audit->after['grand_total']);
        $this->assertSame('paid', $audit->after['payment_status']);
    }
}
