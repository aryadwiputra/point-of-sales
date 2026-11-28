<?php

namespace App\Enums;

enum DineOrderStatus: string
{
    case Submitted = 'submitted';
    case Accepted = 'accepted';
    case Completed = 'completed';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
}
