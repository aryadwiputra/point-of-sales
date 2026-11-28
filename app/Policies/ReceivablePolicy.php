<?php

namespace App\Policies;

use App\Models\Receivable;
use App\Models\User;
use App\Services\OutletAccessService;

class ReceivablePolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, Receivable $receivable): bool
    {
        return $this->canAccess($user, $receivable);
    }

    public function pay(User $user, Receivable $receivable): bool
    {
        return $this->canAccess($user, $receivable);
    }

    private function canAccess(User $user, Receivable $receivable): bool
    {
        return $this->outletAccess->canUseWarehouse($user, $receivable->transaction?->warehouse);
    }
}
