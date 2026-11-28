<?php

namespace App\Enums;

enum KitchenItemStatus: string
{
    case Queued = 'queued';
    case Cooking = 'cooking';
    case Ready = 'ready';
    case Cancelled = 'cancelled';
}
