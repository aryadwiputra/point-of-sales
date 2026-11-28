<?php

namespace App\Models\Concerns;

use BackedEnum;

trait HasStatusFilterScope
{
    public function scopeWithStatus($query, BackedEnum|string|null $status = null)
    {
        if ($status instanceof BackedEnum) {
            $status = $status->value;
        }

        if ($status !== null && $status !== '') {
            $query->where('status', $status);
        }

        return $query;
    }
}
