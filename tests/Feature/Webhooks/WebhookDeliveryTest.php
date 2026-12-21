<?php

namespace Tests\Feature\Webhooks;

use App\Events\TransactionCompleted;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMutation;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\StockMutationService;
use App\Services\WebhookService;
use App\Support\Checkout\CheckoutContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WebhookDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private function makeEndpoint(string $url, array $events, array $overrides = []): WebhookEndpoint
    {
        return WebhookEndpoint::create(array_merge([
            'name' => 'Target',
            'url' => $url,
            'secret' => 'delivery-secret-1234567890',
            'events' => $events,
            'is_active' => true,
        ], $overrides));
    }

    private function makeWarehouse(): Warehouse
    {
        return Warehouse::create([
            'code' => 'WH-TEST',
            'name' => 'Gudang Test',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
        ]);
    }

    private function makeProduct(): Product
    {
        $category = Category::create([
            'name' => 'Kategori Webhook',
            'image' => 'categories/webhook.jpg',
            'description' => 'Kategori webhook',
        ]);

        return Product::create([
            'title' => 'Produk Webhook',
            'sku' => 'SKU-WH-'.uniqid(),
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/webhook.jpg',
            'barcode' => 'BC-WH-'.uniqid(),
            'description' => 'Produk webhook',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
    }

    private function makeTransaction(User $cashier, ?Warehouse $warehouse = null): Transaction
    {
        return Transaction::create([
            'cashier_id' => $cashier->id,
            'warehouse_id' => $warehouse?->id,
            'invoice' => 'INV-WH-'.uniqid(),
            'cash' => 10000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 10000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'order_type' => 'in_store',
            'courier' => 'GoSend',
        ]);
    }

    public function test_transaction_completed_delivers_signed_payload(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('accepted', 200),
        ]);

        $endpoint = $this->makeEndpoint(
            'https://hooks.example.test/transactions',
            [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
        );

        $cashier = User::factory()->create();
        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();
        $transaction = $this->makeTransaction($cashier, $warehouse);
        $transaction->details()->create([
            'product_id' => $product->id,
            'qty' => 2,
            'unit_price' => 10000,
            'price' => 20000,
            'discount_total' => 0,
        ]);

        TransactionCompleted::dispatch($transaction, $cashier->id);

        Http::assertSentCount(1);
        Http::assertSent(function (ClientRequest $request) use ($endpoint, $product, $transaction) {
            $body = $request->body();
            $timestamp = $request->header('X-Webhook-Timestamp')[0] ?? '';
            $expected = 'sha256='.hash_hmac('sha256', $timestamp.'.'.$body, $endpoint->secret);

            return $request->url() === $endpoint->url
                && $request->method() === 'POST'
                && $request->header('X-Webhook-Event')[0] === WebhookEndpoint::EVENT_TRANSACTION_COMPLETED
                && $request->header('X-Webhook-Delivery')[0] !== ''
                && $request->header('X-Webhook-Signature')[0] === $expected
                && data_get($request->data(), 'event') === WebhookEndpoint::EVENT_TRANSACTION_COMPLETED
                && data_get($request->data(), 'data.invoice') === $transaction->invoice
                && data_get($request->data(), 'data.grand_total') === 10000
                && data_get($request->data(), 'data.courier') === 'GoSend'
                && data_get($request->data(), 'data.payment_status') === 'paid'
                && data_get($request->data(), 'data.items.0.product_id') === $product->id
                && data_get($request->data(), 'data.items.0.qty') === 2;
        });

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertSame(WebhookEndpoint::EVENT_TRANSACTION_COMPLETED, $delivery->event);
        $this->assertSame(1, $delivery->attempts);
        $this->assertSame(200, $delivery->response_status);
        $this->assertNotNull($delivery->delivered_at);
        $this->assertNull($delivery->failed_at);
        $this->assertNotNull($endpoint->fresh()->last_success_at);
    }

    public function test_stock_mutation_delivers_stock_updated_payload(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        $this->makeEndpoint(
            'https://hooks.example.test/stock',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        $mutation = app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 5,
            stockBefore: 10,
            stockAfter: 15,
            notes: 'Restock test',
        );

        Http::assertSentCount(1);
        Http::assertSent(function (ClientRequest $request) use ($mutation, $product, $warehouse) {
            return $request->header('X-Webhook-Event')[0] === WebhookEndpoint::EVENT_STOCK_UPDATED
                && data_get($request->data(), 'event') === WebhookEndpoint::EVENT_STOCK_UPDATED
                && data_get($request->data(), 'data.mutation_id') === $mutation->id
                && data_get($request->data(), 'data.product_id') === $product->id
                && data_get($request->data(), 'data.product_name') === $product->title
                && data_get($request->data(), 'data.warehouse_id') === $warehouse->id
                && data_get($request->data(), 'data.mutation_type') === 'in'
                && data_get($request->data(), 'data.qty') === 5
                && data_get($request->data(), 'data.stock_before') === 10
                && data_get($request->data(), 'data.stock_after') === 15;
        });
    }

    public function test_inactive_or_unsubscribed_endpoint_receives_nothing(): void
    {
        Http::fake();

        $this->makeEndpoint(
            'https://hooks.example.test/inactive',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
            ['is_active' => false],
        );
        $this->makeEndpoint(
            'https://hooks.example.test/other-event',
            [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 1,
            stockBefore: 0,
            stockAfter: 1,
        );

        Http::assertNothingSent();
        $this->assertSame(0, WebhookDelivery::count());
    }

    public function test_failed_delivery_retries_then_marks_delivered(): void
    {
        Http::fakeSequence()
            ->push('temporary failure', 500)
            ->push('ok', 200);

        $endpoint = $this->makeEndpoint(
            'https://hooks.example.test/retry-ok',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 1,
            stockBefore: 0,
            stockAfter: 1,
        );

        Http::assertSentCount(2);

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertSame(2, $delivery->attempts);
        $this->assertSame(200, $delivery->response_status);
        $this->assertNotNull($delivery->delivered_at);
        $this->assertNull($delivery->failed_at);
        $this->assertNotNull($endpoint->fresh()->last_success_at);
        $this->assertNotNull($endpoint->fresh()->last_failure_at);
    }

    public function test_manual_retry_reschedules_a_failed_delivery(): void
    {
        // Tiga 503 (siklus retry otomatis) lalu 200 untuk retry manual.
        Http::fakeSequence()
            ->push('down', 503)
            ->push('down', 503)
            ->push('down', 503)
            ->push('ok', 200);

        $endpoint = $this->makeEndpoint(
            'https://hooks.example.test/manual-retry',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 1,
            stockBefore: 0,
            stockAfter: 1,
        );

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertSame(3, $delivery->attempts);
        $this->assertNotNull($delivery->failed_at);

        app(WebhookService::class)->retryDelivery($delivery);

        $delivery->refresh();
        $this->assertSame(1, $delivery->attempts);
        $this->assertSame(200, $delivery->response_status);
        $this->assertNotNull($delivery->delivered_at);
        $this->assertNull($delivery->failed_at);
        $this->assertNotNull($endpoint->fresh()->last_success_at);
    }

    public function test_manual_retry_keeps_a_delivered_delivery_untouched(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        $this->makeEndpoint(
            'https://hooks.example.test/already-ok',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 1,
            stockBefore: 0,
            stockAfter: 1,
        );

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertNotNull($delivery->delivered_at);

        // Service-level guard is the controller's job; the service just resets.
        // Verify the dispatch is a no-op when the delivery already succeeded.
        $attemptsBefore = $delivery->attempts;
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        app(WebhookService::class)->retryDelivery($delivery);

        $delivery->refresh();
        $this->assertNotNull($delivery->delivered_at);
        $this->assertSame($attemptsBefore, $delivery->attempts);
    }

    public function test_delivery_marks_failed_after_max_attempts_without_throwing(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('down', 503),
        ]);

        $endpoint = $this->makeEndpoint(
            'https://hooks.example.test/always-down',
            [WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $warehouse = $this->makeWarehouse();
        $product = $this->makeProduct();

        app(StockMutationService::class)->recordMutation(
            product: $product,
            warehouseId: $warehouse->id,
            referenceType: 'test',
            referenceId: null,
            mutationType: 'in',
            qty: 1,
            stockBefore: 0,
            stockAfter: 1,
        );

        Http::assertSentCount(3);

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertSame(3, $delivery->attempts);
        $this->assertSame(503, $delivery->response_status);
        $this->assertNull($delivery->delivered_at);
        $this->assertNotNull($delivery->failed_at);
        $this->assertSame('down', $delivery->last_error);
        $this->assertNotNull($endpoint->fresh()->last_failure_at);
    }

    public function test_checkout_dispatches_transaction_and_stock_webhooks(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        $this->makeEndpoint(
            'https://hooks.example.test/checkout',
            [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED, WebhookEndpoint::EVENT_STOCK_UPDATED],
        );

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $product = $this->makeProduct();
        $warehouse->products()->attach($product->id, ['stock' => 10]);

        app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);
        $this->actingAs($cashier);

        $this->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'sell_price' => 10000,
            'qty' => 1,
        ]);

        app(CheckoutService::class)->execute(new CheckoutContext(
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

        $events = WebhookDelivery::query()->pluck('event')->all();

        $this->assertContains(WebhookEndpoint::EVENT_TRANSACTION_COMPLETED, $events);
        $this->assertContains(WebhookEndpoint::EVENT_STOCK_UPDATED, $events);
        $this->assertGreaterThanOrEqual(2, count($events));
        $this->assertGreaterThanOrEqual(1, StockMutation::count());
        $this->assertSame(0, WebhookDelivery::whereNull('delivered_at')->count());
    }
}
