<?php

namespace App\Enums;

enum KitchenTicketStatus: string
{
    case Open = 'open';
    case Ready = 'ready';
    case Cancelled = 'cancelled';
    case Closed = 'closed';
}
