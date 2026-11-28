<?php

namespace Tests\Feature\Models;

use App\Enums\CashierShiftStatus;
use App\Enums\DineBillStatus;
use App\Enums\DineOrderStatus;
use App\Enums\DineSessionStatus;
use App\Enums\DocumentStatus;
use App\Enums\KitchenItemStatus;
use App\Enums\KitchenTicketStatus;
use App\Enums\OrderType;
use App\Enums\PayableStatus;
use App\Enums\PaymentStatus;
use App\Enums\SalesReturnStatus;
use App\Enums\SalesReturnType;
use App\Enums\StockOpnameStatus;
use App\Http\Resources\TransactionResource;
use App\Models\CashierShift;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Payable;
use App\Models\PurchaseOrder;
use App\Models\Receivable;
use App\Models\SalesReturn;
use App\Models\StockOpname;
use App\Models\StockTransfer;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EnumCastTest extends TestCase
{
    use RefreshDatabase;

    public function test_transaction_casts_payment_status_and_order_type_from_string(): void
    {
        $transaction = $this->makeTransaction([
            'payment_status' => 'paid',
            'order_type' => 'takeaway',
        ]);

        $this->assertSame(PaymentStatus::Paid, $transaction->payment_status);
        $this->assertSame(OrderType::Takeaway, $transaction->order_type);
        $this->assertSame('paid', $transaction->toArray()['payment_status']);
        $this->assertSame('takeaway', $transaction->toArray()['order_type']);

        $resource = (new TransactionResource($transaction))->toArray(request());
        $this->assertSame('paid', $resource['payment_status']);
    }

    public function test_transaction_accepts_string_assignment_and_persists_the_same_value(): void
    {
        $transaction = $this->makeTransaction(['payment_status' => 'paid']);

        $transaction->payment_status = 'pending';
        $transaction->save();

        $this->assertSame(PaymentStatus::Pending, $transaction->fresh()->payment_status);
        $this->assertDatabaseHas('transactions', [
            'id' => $transaction->id,
            'payment_status' => 'pending',
        ]);
    }

    public function test_transaction_tender_casts_payment_status(): void
    {
        $transaction = $this->makeTransaction();
        $tender = $transaction->tenders()->create([
            'method' => 'cash',
            'amount' => 10000,
            'payment_status' => 'pending',
        ]);

        $this->assertSame(PaymentStatus::Pending, $tender->fresh()->payment_status);
        $this->assertSame('pending', $tender->fresh()->toArray()['payment_status']);
    }

    public function test_receivable_casts_status_and_keeps_string_serialization(): void
    {
        $receivable = Receivable::create([
            'invoice' => 'RCV-ENUM-1',
            'total' => 100000,
            'paid' => 40000,
            'status' => 'partial',
        ]);

        $this->assertSame(PaymentStatus::Partial, $receivable->status);
        $this->assertSame('partial', $receivable->toArray()['status']);
    }

    public function test_dine_order_casts_payment_status(): void
    {
        $table = DiningTable::create([
            'name' => 'T-01',
            'token' => 'table-token-01',
        ]);

        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'payment_status' => 'unpaid',
        ]);

        $this->assertSame(PaymentStatus::Unpaid, $order->fresh()->payment_status);
        $this->assertSame('unpaid', $order->fresh()->toArray()['payment_status']);
    }

    public function test_cashier_shift_casts_status_and_uses_enum_comparison_path(): void
    {
        $user = User::factory()->create();

        $shift = CashierShift::create([
            'user_id' => $user->id,
            'opened_by' => $user->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'status' => 'closed',
        ]);

        $this->assertSame(CashierShiftStatus::Closed, $shift->status);
        $this->assertFalse($shift->isOpen());
        $this->assertSame('closed', $shift->toArray()['status']);
    }

    public function test_receivable_aging_bucket_compares_status_enum(): void
    {
        $receivable = Receivable::create([
            'invoice' => 'RCV-ENUM-2',
            'total' => 100000,
            'paid' => 100000,
            'status' => 'paid',
        ]);

        $this->assertSame('paid', $receivable->aging_bucket);
    }

    public function test_dine_session_casts_status(): void
    {
        $table = DiningTable::create(['name' => 'T-ENUM-1', 'token' => 'table-token-enum-1']);
        $session = DineSession::create([
            'dine_table_id' => $table->id,
            'opened_at' => now(),
            'status' => 'open',
        ]);

        $this->assertSame(DineSessionStatus::Open, $session->status);
        $this->assertTrue($session->isOpen());
        $this->assertSame('open', $session->toArray()['status']);

        $session->status = 'closed';
        $session->save();

        $this->assertSame(DineSessionStatus::Closed, $session->fresh()->status);
    }

    public function test_dine_bill_casts_status(): void
    {
        $table = DiningTable::create(['name' => 'T-ENUM-2', 'token' => 'table-token-enum-2']);
        $session = DineSession::create([
            'dine_table_id' => $table->id,
            'opened_at' => now(),
        ]);

        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => 'pending_approval',
        ]);

        $this->assertSame(DineBillStatus::PendingApproval, $bill->status);
        $this->assertSame('pending_approval', $bill->toArray()['status']);

        $bill->status = 'settled';
        $bill->save();

        $this->assertSame(DineBillStatus::Settled, $bill->fresh()->status);
    }

    public function test_dine_order_casts_status_and_payment_status(): void
    {
        $table = DiningTable::create(['name' => 'T-ENUM-3', 'token' => 'table-token-enum-3']);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'status' => 'accepted',
            'payment_status' => 'unpaid',
        ]);

        $this->assertSame(DineOrderStatus::Accepted, $order->status);
        $this->assertSame(PaymentStatus::Unpaid, $order->payment_status);
        $this->assertSame('accepted', $order->toArray()['status']);
        $this->assertSame('unpaid', $order->toArray()['payment_status']);

        $order->status = 'completed';
        $order->save();

        $this->assertSame(DineOrderStatus::Completed, $order->fresh()->status);
    }

    public function test_kitchen_ticket_casts_status(): void
    {
        $station = KitchenStation::create(['name' => 'Hot', 'sort_order' => 0, 'is_active' => true]);
        $ticket = KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'status' => 'ready',
            'order_type' => 'dine_in',
            'placed_at' => now(),
        ]);

        $this->assertSame(KitchenTicketStatus::Ready, $ticket->status);
        $this->assertSame('ready', $ticket->toArray()['status']);

        $ticket->status = 'closed';
        $ticket->save();

        $this->assertSame(KitchenTicketStatus::Closed, $ticket->fresh()->status);
    }

    public function test_kitchen_ticket_item_casts_status(): void
    {
        $station = KitchenStation::create(['name' => 'Cold', 'sort_order' => 1, 'is_active' => true]);
        $ticket = KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'order_type' => 'takeaway',
            'placed_at' => now(),
        ]);

        $item = KitchenTicketItem::create([
            'kitchen_ticket_id' => $ticket->id,
            'product_name' => 'Es Teh',
            'qty' => 1,
            'status' => 'cooking',
        ]);

        $this->assertSame(KitchenItemStatus::Cooking, $item->status);
        $this->assertTrue($item->isActive());
        $this->assertSame('cooking', $item->toArray()['status']);

        $item->status = 'cancelled';
        $item->save();

        $this->assertSame(KitchenItemStatus::Cancelled, $item->fresh()->status);
        $this->assertFalse($item->fresh()->isActive());
    }

    public function test_sales_return_casts_status_and_return_type(): void
    {
        $salesReturn = SalesReturn::create([
            'code' => 'SR-ENUM-1',
            'transaction_id' => $this->makeTransaction()->id,
            'status' => 'draft',
            'return_type' => 'store_credit',
        ]);

        $this->assertSame(SalesReturnStatus::Draft, $salesReturn->status);
        $this->assertSame(SalesReturnType::StoreCredit, $salesReturn->return_type);
        $this->assertTrue($salesReturn->isDraft());
        $this->assertSame('draft', $salesReturn->toArray()['status']);
        $this->assertSame('store_credit', $salesReturn->toArray()['return_type']);
        $this->assertStringContainsString('"status":"draft"', $salesReturn->toJson());

        $salesReturn->status = 'completed';
        $salesReturn->return_type = 'refund_cash';
        $salesReturn->save();

        $this->assertSame(SalesReturnStatus::Completed, $salesReturn->fresh()->status);
        $this->assertSame(SalesReturnType::RefundCash, $salesReturn->fresh()->return_type);
    }

    public function test_purchase_order_casts_status(): void
    {
        $order = PurchaseOrder::create([
            'document_number' => 'PO-ENUM-1',
            'status' => 'partial_received',
        ]);

        $this->assertSame(DocumentStatus::PartialReceived, $order->status);
        $this->assertSame('partial_received', $order->toArray()['status']);

        $order->status = 'completed';
        $order->save();

        $this->assertSame(DocumentStatus::Completed, $order->fresh()->status);
    }

    public function test_stock_transfer_casts_status(): void
    {
        $user = User::factory()->create();
        $source = Warehouse::factory()->create();
        $destination = Warehouse::factory()->create();

        $transfer = StockTransfer::create([
            'source_warehouse_id' => $source->id,
            'destination_warehouse_id' => $destination->id,
            'document_number' => 'ST-ENUM-1',
            'status' => 'in_transit',
            'created_by' => $user->id,
        ]);

        $this->assertSame(DocumentStatus::InTransit, $transfer->status);
        $this->assertTrue($transfer->isInTransit());
        $this->assertSame('in_transit', $transfer->toArray()['status']);

        $transfer->status = 'completed';
        $transfer->save();

        $this->assertSame(DocumentStatus::Completed, $transfer->fresh()->status);
        $this->assertTrue($transfer->fresh()->isCompleted());
    }

    public function test_payable_casts_status_and_compares_enum_for_aging(): void
    {
        $payable = Payable::create([
            'document_number' => 'PAY-ENUM-1',
            'total' => 100000,
            'paid' => 100000,
            'status' => 'paid',
        ]);

        $this->assertSame(PayableStatus::Paid, $payable->status);
        $this->assertSame('paid', $payable->toArray()['status']);
        $this->assertSame('paid', $payable->aging_bucket);

        $payable->status = 'partial';
        $payable->save();

        $this->assertSame(PayableStatus::Partial, $payable->fresh()->status);
    }

    public function test_stock_opname_casts_status(): void
    {
        $opname = StockOpname::create([
            'code' => 'SO-ENUM-1',
            'status' => 'finalized',
        ]);

        $this->assertSame(StockOpnameStatus::Finalized, $opname->status);
        $this->assertFalse($opname->isDraft());
        $this->assertSame('finalized', $opname->toArray()['status']);

        $opname->status = 'draft';
        $opname->save();

        $this->assertSame(StockOpnameStatus::Draft, $opname->fresh()->status);
        $this->assertTrue($opname->fresh()->isDraft());
    }

    private function makeTransaction(array $overrides = []): Transaction
    {
        $user = User::factory()->create();
        $warehouse = Warehouse::factory()->create();

        return Transaction::create(array_merge([
            'cashier_id' => $user->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => 'TRX-ENUM-'.uniqid(),
            'cash' => 100000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 100000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ], $overrides));
    }
}
