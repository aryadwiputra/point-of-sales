<?php

namespace App\Policies;

use App\Models\Payable;
use App\Models\User;
use App\Services\OutletAccessService;

class PayablePolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, Payable $payable): bool
    {
        return $this->canAccess($user, $payable);
    }

    public function pay(User $user, Payable $payable): bool
    {
        return $this->canAccess($user, $payable);
    }

    private function canAccess(User $user, Payable $payable): bool
    {
        return $this->outletAccess->canUseWarehouse($user, $payable->purchaseOrder?->warehouse);
    }
}
