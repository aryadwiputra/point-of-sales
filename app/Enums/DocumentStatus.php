<?php

namespace App\Enums;

enum DocumentStatus: string
{
    case Draft = 'draft';
    case Ordered = 'ordered';
    case PartialReceived = 'partial_received';
    case InTransit = 'in_transit';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
}
