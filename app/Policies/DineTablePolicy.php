<?php

namespace App\Policies;

use App\Models\DiningTable;
use App\Models\User;
use App\Services\OutletAccessService;

class DineTablePolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, DiningTable $dineTable): bool
    {
        return $this->canAccess($user, $dineTable);
    }

    public function update(User $user, DiningTable $dineTable): bool
    {
        return $this->canAccess($user, $dineTable);
    }

    public function delete(User $user, DiningTable $dineTable): bool
    {
        return $this->canAccess($user, $dineTable);
    }

    private function canAccess(User $user, DiningTable $dineTable): bool
    {
        $outlet = $this->outletAccess->activeOutlet(request(), $user);
        $outletId = $dineTable->area?->outlet_id;

        return $outletId === null
            || ($outlet && (int) $outletId === (int) $outlet->id);
    }
}
