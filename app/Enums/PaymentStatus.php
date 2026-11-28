<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Paid = 'paid';
    case Unpaid = 'unpaid';
    case Pending = 'pending';
    case PendingApproval = 'pending_approval';
    case Failed = 'failed';
    case Partial = 'partial';
    case Overdue = 'overdue';
}
