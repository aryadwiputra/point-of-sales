<?php

namespace App\Policies;

use App\Models\DineOrder;
use App\Models\Outlet;
use App\Models\User;
use App\Services\OutletAccessService;

class DineOrderPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, DineOrder $dineOrder): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        $accessibleOutletIds = $this->outletAccess->accessibleOutlets($user)->pluck('id');

        if ($accessibleOutletIds->isEmpty()) {
            return true;
        }

        $outletId = $dineOrder->table?->area?->outlet_id;

        if ($outletId === null) {
            return Outlet::active()->count() <= 1;
        }

        return $accessibleOutletIds->contains((int) $outletId);
    }

    public function process(User $user, DineOrder $dineOrder): bool
    {
        return $this->view($user, $dineOrder);
    }
}
