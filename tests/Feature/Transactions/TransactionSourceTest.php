<?php

namespace Tests\Feature\Transactions;

use App\Enums\TransactionSource;
use App\Models\Category;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Queries\Transactions\TransactionIndexQuery;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionSourceTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();

        $category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);

        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->product = Product::create([
            'title' => 'Produk Test',
            'sku' => 'SKU-SRC-'.self::$seq++,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 100,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-SRC-'.uniqid(),
            'description' => 'Deskripsi produk test',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $this->warehouse->products()->attach($this->product->id, ['stock' => 100]);

        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );

        $this->actingAs($this->cashier);
    }

    private function context(?TransactionSource $source): CheckoutContext
    {
        $this->post(route('transactions.addToCart'), [
            'product_id' => $this->product->id,
            'sell_price' => 10000,
            'qty' => 1,
        ]);

        return new CheckoutContext(
            userId: $this->cashier->id,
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
            source: $source,
        );
    }

    public function test_checkout_without_source_defaults_to_pos(): void
    {
        $result = app(CheckoutService::class)->execute($this->context(null));

        $this->assertSame(TransactionSource::Pos, $result->transaction->source);
        $this->assertSame('pos', $result->transaction->fresh()->source->value);
    }

    public function test_checkout_with_explicit_api_source_persists_api(): void
    {
        $result = app(CheckoutService::class)->execute($this->context(TransactionSource::Api));

        $this->assertSame(TransactionSource::Api, $result->transaction->source);
    }

    public function test_history_source_filter_returns_only_matching_transactions(): void
    {
        $result = app(CheckoutService::class)->execute($this->context(null));
        $shiftId = $result->transaction->cashier_shift_id;

        $apiTransaction = Transaction::create([
            'cashier_id' => $this->cashier->id,
            'cashier_shift_id' => $shiftId,
            'warehouse_id' => $this->warehouse->id,
            'customer_id' => null,
            'invoice' => 'TRX-SRC-API',
            'cash' => 10000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 10000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => TransactionSource::Api->value,
        ]);

        $this->assertSame(2, Transaction::count());

        $posOnly = app(TransactionIndexQuery::class)
            ->history($this->cashier, ['source' => TransactionSource::Pos->value], 10);

        $this->assertCount(1, $posOnly['transactions']);
        $this->assertSame($result->transaction->invoice, $posOnly['transactions']->first()['invoice']);

        $apiOnly = app(TransactionIndexQuery::class)
            ->history($this->cashier, ['source' => TransactionSource::Api->value], 10);

        $this->assertCount(1, $apiOnly['transactions']);
        $this->assertSame($apiTransaction->invoice, $apiOnly['transactions']->first()['invoice']);
    }
}
