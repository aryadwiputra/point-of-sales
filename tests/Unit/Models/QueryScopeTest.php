<?php

namespace Tests\Unit\Models;

use App\Enums\DocumentStatus;
use App\Models\CustomerCampaign;
use App\Models\Outlet;
use App\Models\PurchaseOrder;
use App\Models\StockOpname;
use App\Models\SupplierReturn;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QueryScopeTest extends TestCase
{
    use RefreshDatabase;

    private int $sequence = 0;

    public function test_created_between_is_a_noop_when_bounds_are_null(): void
    {
        $this->makeTransaction(['created_at' => '2026-01-01 10:00:00']);
        $this->makeTransaction(['created_at' => '2026-02-01 10:00:00']);

        $this->assertSame(2, Transaction::query()->createdBetween()->count());
        $this->assertSame(2, Transaction::query()->createdBetween(null, null)->count());
    }

    public function test_created_between_includes_the_full_boundary_days(): void
    {
        $this->makeTransaction(['created_at' => '2026-01-01 00:00:00']);
        $this->makeTransaction(['created_at' => '2026-01-01 23:59:59']);
        $this->makeTransaction(['created_at' => '2026-01-02 12:00:00']);
        $this->makeTransaction(['created_at' => '2026-01-03 00:00:00']);

        $this->assertSame(2, Transaction::query()->createdBetween('2026-01-01', '2026-01-01')->count());
        $this->assertSame(3, Transaction::query()->createdBetween('2026-01-01', '2026-01-02')->count());
        $this->assertSame(1, Transaction::query()->createdBetween('2026-01-03', null)->count());
        $this->assertSame(3, Transaction::query()->createdBetween(null, '2026-01-02')->count());
    }

    public function test_for_warehouse_is_a_noop_on_null_and_filters_when_given(): void
    {
        $warehouseA = Warehouse::factory()->create();
        $warehouseB = Warehouse::factory()->create();

        $this->makeTransaction(['warehouse_id' => $warehouseA->id]);
        $this->makeTransaction(['warehouse_id' => $warehouseB->id]);

        $this->assertSame(2, Transaction::query()->forWarehouse()->count());
        $this->assertSame(2, Transaction::query()->forWarehouse(null)->count());
        $this->assertSame(1, Transaction::query()->forWarehouse($warehouseA->id)->count());
        $this->assertSame(
            $warehouseA->id,
            (int) Transaction::query()->forWarehouse($warehouseA->id)->value('warehouse_id')
        );
    }

    public function test_with_status_accepts_null_string_and_enum(): void
    {
        PurchaseOrder::create(['document_number' => 'PO-SCOPE-DRAFT', 'status' => 'draft']);
        PurchaseOrder::create(['document_number' => 'PO-SCOPE-DONE', 'status' => 'completed']);

        $this->assertSame(2, PurchaseOrder::query()->withStatus()->count());
        $this->assertSame(2, PurchaseOrder::query()->withStatus(null)->count());
        $this->assertSame(1, PurchaseOrder::query()->withStatus('draft')->count());
        $this->assertSame(1, PurchaseOrder::query()->withStatus(DocumentStatus::Completed)->count());
        $this->assertSame(
            DocumentStatus::Completed,
            PurchaseOrder::query()->withStatus(DocumentStatus::Completed)->value('status')
        );
    }

    public function test_with_status_applies_to_string_status_models(): void
    {
        SupplierReturn::create(['document_number' => 'SR-SCOPE-DRAFT', 'status' => 'draft']);
        SupplierReturn::create(['document_number' => 'SR-SCOPE-DONE', 'status' => 'completed']);

        CustomerCampaign::create([
            'name' => 'Scope Promo',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'status' => CustomerCampaign::STATUS_READY,
        ]);
        CustomerCampaign::create([
            'name' => 'Scope Reminder',
            'type' => CustomerCampaign::TYPE_DUE_DATE_REMINDER,
            'status' => CustomerCampaign::STATUS_CANCELLED,
        ]);

        $this->assertSame(1, SupplierReturn::query()->withStatus('draft')->count());
        $this->assertSame(2, SupplierReturn::query()->withStatus()->count());
        $this->assertSame(1, CustomerCampaign::query()->withStatus(CustomerCampaign::STATUS_READY)->count());
        $this->assertSame(1, CustomerCampaign::query()->withStatus(CustomerCampaign::STATUS_CANCELLED)->count());
    }

    public function test_stock_opname_combines_date_range_and_warehouse_scopes(): void
    {
        $warehouseA = Warehouse::factory()->create();
        $warehouseB = Warehouse::factory()->create();

        $inside = StockOpname::create(['code' => 'SO-SCOPE-1', 'warehouse_id' => $warehouseA->id, 'status' => 'draft']);
        $inside->forceFill(['created_at' => '2026-03-15 09:00:00'])->saveQuietly();

        $otherWarehouse = StockOpname::create(['code' => 'SO-SCOPE-2', 'warehouse_id' => $warehouseB->id, 'status' => 'draft']);
        $otherWarehouse->forceFill(['created_at' => '2026-03-15 09:00:00'])->saveQuietly();

        $otherMonth = StockOpname::create(['code' => 'SO-SCOPE-3', 'warehouse_id' => $warehouseA->id, 'status' => 'finalized']);
        $otherMonth->forceFill(['created_at' => '2026-04-15 09:00:00'])->saveQuietly();

        $query = StockOpname::query()
            ->createdBetween('2026-03-01', '2026-03-31')
            ->forWarehouse($warehouseA->id);

        $this->assertSame(1, $query->count());
        $this->assertSame('SO-SCOPE-1', $query->first()->code);
        $this->assertSame(1, StockOpname::query()->withStatus('finalized')->count());
    }

    public function test_transaction_for_outlet_filters_by_the_warehouse_outlet(): void
    {
        $outletA = Outlet::create(['code' => 'SCOPE-A', 'name' => 'Scope Outlet A', 'is_active' => true]);
        $outletB = Outlet::create(['code' => 'SCOPE-B', 'name' => 'Scope Outlet B', 'is_active' => true]);

        $warehouseA = Warehouse::factory()->create(['outlet_id' => $outletA->id]);
        $warehouseB = Warehouse::factory()->create(['outlet_id' => $outletB->id]);

        $this->makeTransaction(['warehouse_id' => $warehouseA->id]);
        $this->makeTransaction(['warehouse_id' => $warehouseB->id]);

        $this->assertSame(2, Transaction::query()->forOutlet(null)->count());
        $this->assertSame(1, Transaction::query()->forOutlet($outletA->id)->count());
        $this->assertSame(
            $warehouseA->id,
            (int) Transaction::query()->forOutlet($outletA->id)->value('warehouse_id')
        );
    }

    public function test_transaction_for_cashier_filters_and_is_a_noop_on_null(): void
    {
        $cashierA = User::factory()->create();
        $cashierB = User::factory()->create();

        $this->makeTransaction(['cashier_id' => $cashierA->id]);
        $this->makeTransaction(['cashier_id' => $cashierB->id]);

        $this->assertSame(2, Transaction::query()->forCashier(null)->count());
        $this->assertSame(1, Transaction::query()->forCashier($cashierA->id)->count());
        $this->assertSame(
            $cashierA->id,
            (int) Transaction::query()->forCashier($cashierA->id)->value('cashier_id')
        );
    }

    private function makeTransaction(array $attributes = []): Transaction
    {
        $createdAt = $attributes['created_at'] ?? null;
        unset($attributes['created_at']);

        $transaction = Transaction::create(array_merge([
            'cashier_id' => User::factory()->create()->id,
            'warehouse_id' => Warehouse::factory()->create()->id,
            'invoice' => 'TRX-SCOPE-'.(++$this->sequence).'-'.uniqid(),
            'cash' => 100000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 100000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ], $attributes));

        if ($createdAt !== null) {
            $transaction->forceFill([
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ])->saveQuietly();
        }

        return $transaction;
    }
}
