<?php

namespace Tests\Unit\Enums;

use App\Enums\DineBillStatus;
use App\Enums\DineOrderStatus;
use App\Enums\DineSessionStatus;
use App\Enums\DocumentStatus;
use App\Enums\KitchenItemStatus;
use App\Enums\KitchenTicketStatus;
use App\Enums\PayableStatus;
use App\Enums\SalesReturnStatus;
use App\Enums\SalesReturnType;
use App\Enums\StockOpnameStatus;
use PHPUnit\Framework\TestCase;

class DomainStatusEnumTest extends TestCase
{
    public function test_dine_session_status_values(): void
    {
        $this->assertSame(['open', 'closed'], array_column(DineSessionStatus::cases(), 'value'));
        $this->assertSame(DineSessionStatus::Open, DineSessionStatus::from('open'));
        $this->assertNull(DineSessionStatus::tryFrom('merged'));
    }

    public function test_dine_bill_status_values(): void
    {
        $this->assertSame(
            ['open', 'pending_approval', 'settled', 'void'],
            array_column(DineBillStatus::cases(), 'value')
        );
        $this->assertSame(DineBillStatus::PendingApproval, DineBillStatus::from('pending_approval'));
        $this->assertSame(DineBillStatus::Void, DineBillStatus::tryFrom('void'));
    }

    public function test_dine_order_status_values(): void
    {
        $this->assertSame(
            ['submitted', 'accepted', 'completed', 'rejected', 'cancelled'],
            array_column(DineOrderStatus::cases(), 'value')
        );
        $this->assertSame(DineOrderStatus::Accepted, DineOrderStatus::from('accepted'));
        $this->assertNull(DineOrderStatus::tryFrom('pending'));
    }

    public function test_kitchen_ticket_status_values(): void
    {
        $this->assertSame(
            ['open', 'ready', 'cancelled', 'closed'],
            array_column(KitchenTicketStatus::cases(), 'value')
        );
        $this->assertSame(KitchenTicketStatus::Ready, KitchenTicketStatus::from('ready'));
        $this->assertNull(KitchenTicketStatus::tryFrom('cooking'));
    }

    public function test_kitchen_item_status_values(): void
    {
        $this->assertSame(
            ['queued', 'cooking', 'ready', 'cancelled'],
            array_column(KitchenItemStatus::cases(), 'value')
        );
        $this->assertSame(KitchenItemStatus::Queued, KitchenItemStatus::from('queued'));
        $this->assertSame(KitchenItemStatus::Cancelled, KitchenItemStatus::tryFrom('cancelled'));
    }

    public function test_sales_return_status_and_type_values(): void
    {
        $this->assertSame(['draft', 'completed'], array_column(SalesReturnStatus::cases(), 'value'));
        $this->assertSame(SalesReturnStatus::Completed, SalesReturnStatus::from('completed'));

        $this->assertSame(['refund_cash', 'store_credit'], array_column(SalesReturnType::cases(), 'value'));
        $this->assertSame(SalesReturnType::StoreCredit, SalesReturnType::from('store_credit'));
        $this->assertNull(SalesReturnType::tryFrom('refund'));
    }

    public function test_document_status_values(): void
    {
        $this->assertSame(
            ['draft', 'ordered', 'partial_received', 'in_transit', 'completed', 'cancelled'],
            array_column(DocumentStatus::cases(), 'value')
        );
        $this->assertSame(DocumentStatus::PartialReceived, DocumentStatus::from('partial_received'));
        $this->assertSame(DocumentStatus::InTransit, DocumentStatus::tryFrom('in_transit'));
    }

    public function test_payable_status_values(): void
    {
        $this->assertSame(
            ['unpaid', 'partial', 'paid', 'overdue'],
            array_column(PayableStatus::cases(), 'value')
        );
        $this->assertSame(PayableStatus::Overdue, PayableStatus::from('overdue'));
        $this->assertNull(PayableStatus::tryFrom('failed'));
    }

    public function test_stock_opname_status_values(): void
    {
        $this->assertSame(['draft', 'finalized'], array_column(StockOpnameStatus::cases(), 'value'));
        $this->assertSame(StockOpnameStatus::Finalized, StockOpnameStatus::from('finalized'));
        $this->assertNull(StockOpnameStatus::tryFrom('cancelled'));
    }
}
