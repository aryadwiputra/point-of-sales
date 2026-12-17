<?php

namespace App\Events;

use App\Models\StockMutation;
use Illuminate\Foundation\Events\Dispatchable;

class StockMutated
{
    use Dispatchable;

    public function __construct(
        public readonly StockMutation $mutation,
    ) {}
}
