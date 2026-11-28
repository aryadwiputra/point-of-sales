<?php

namespace App\Policies;

use App\Models\DineArea;
use App\Models\User;
use App\Services\OutletAccessService;

class DineAreaPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, DineArea $dineArea): bool
    {
        return $this->canAccess($user, $dineArea);
    }

    public function update(User $user, DineArea $dineArea): bool
    {
        return $this->canAccess($user, $dineArea);
    }

    public function delete(User $user, DineArea $dineArea): bool
    {
        return $this->canAccess($user, $dineArea);
    }

    private function canAccess(User $user, DineArea $dineArea): bool
    {
        $outlet = $this->outletAccess->activeOutlet(request(), $user);

        return $dineArea->outlet_id === null
            || ($outlet && (int) $dineArea->outlet_id === (int) $outlet->id);
    }
}
