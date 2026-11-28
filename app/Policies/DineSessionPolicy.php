<?php

namespace App\Policies;

use App\Models\DineSession;
use App\Models\User;
use App\Services\OutletAccessService;

class DineSessionPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, DineSession $dineSession): bool
    {
        return $this->canAccess($user, $dineSession);
    }

    public function close(User $user, DineSession $dineSession): bool
    {
        return $this->canAccess($user, $dineSession);
    }

    public function update(User $user, DineSession $dineSession): bool
    {
        return $this->canAccess($user, $dineSession);
    }

    public function delete(User $user, DineSession $dineSession): bool
    {
        return $this->canAccess($user, $dineSession);
    }

    private function canAccess(User $user, DineSession $dineSession): bool
    {
        $dineSession->loadMissing('table.area');
        $outlet = $this->outletAccess->activeOutlet(request(), $user);
        $outletId = $dineSession->table?->area?->outlet_id;

        return $outletId === null
            || ! $outlet
            || (int) $outletId === (int) $outlet->id;
    }
}
