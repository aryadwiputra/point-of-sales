<?php

namespace Tests\Unit\Enums;

use App\Enums\CashierShiftStatus;
use App\Enums\OrderType;
use App\Enums\PaymentStatus;
use PHPUnit\Framework\TestCase;

class CoreStatusEnumTest extends TestCase
{
    public function test_payment_status_values(): void
    {
        $this->assertSame(
            ['paid', 'unpaid', 'pending', 'pending_approval', 'failed', 'partial', 'overdue'],
            array_column(PaymentStatus::cases(), 'value')
        );
    }

    public function test_payment_status_from_and_try_from(): void
    {
        $this->assertSame(PaymentStatus::Paid, PaymentStatus::from('paid'));
        $this->assertSame(PaymentStatus::PendingApproval, PaymentStatus::tryFrom('pending_approval'));
        $this->assertNull(PaymentStatus::tryFrom('unknown'));
    }

    public function test_order_type_values_and_labels(): void
    {
        $this->assertSame(['in_store', 'takeaway', 'delivery'], OrderType::values());
        $this->assertSame(OrderType::InStore, OrderType::from('in_store'));
        $this->assertSame(OrderType::Takeaway, OrderType::tryFrom('takeaway'));
        $this->assertNull(OrderType::tryFrom('dine_in'));
        $this->assertSame('Di Tempat', OrderType::InStore->label());
        $this->assertSame('Bawa Pulang', OrderType::Takeaway->label());
        $this->assertSame('Diantar', OrderType::Delivery->label());
    }

    public function test_cashier_shift_status_values(): void
    {
        $this->assertSame(['open', 'closed', 'force_closed'], array_column(CashierShiftStatus::cases(), 'value'));
        $this->assertSame(CashierShiftStatus::Open, CashierShiftStatus::from('open'));
        $this->assertSame(CashierShiftStatus::ForceClosed, CashierShiftStatus::tryFrom('force_closed'));
        $this->assertNull(CashierShiftStatus::tryFrom('unknown'));
    }
}
