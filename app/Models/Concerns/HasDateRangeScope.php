<?php

namespace App\Models\Concerns;

use Illuminate\Support\Carbon;

trait HasDateRangeScope
{
    public function scopeCreatedBetween($query, $from = null, $to = null)
    {
        if ($from !== null && $from !== '') {
            $query->where('created_at', '>=', Carbon::parse($from)->startOfDay());
        }

        if ($to !== null && $to !== '') {
            $query->where('created_at', '<=', Carbon::parse($to)->endOfDay());
        }

        return $query;
    }
}
