<?php

namespace App\Enums;

enum DineBillStatus: string
{
    case Open = 'open';
    case PendingApproval = 'pending_approval';
    case Settled = 'settled';
    case Void = 'void';
}
