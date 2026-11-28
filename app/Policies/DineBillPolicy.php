<?php

namespace App\Policies;

use App\Models\DineBill;
use App\Models\User;
use App\Services\OutletAccessService;

class DineBillPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, DineBill $dineBill): bool
    {
        return $this->canAccess($user, $dineBill);
    }

    public function update(User $user, DineBill $dineBill): bool
    {
        return $this->canAccess($user, $dineBill);
    }

    public function delete(User $user, DineBill $dineBill): bool
    {
        return $this->canAccess($user, $dineBill);
    }

    public function settle(User $user, DineBill $dineBill): bool
    {
        return $this->canAccess($user, $dineBill);
    }

    private function canAccess(User $user, DineBill $dineBill): bool
    {
        $dineBill->loadMissing('session.table.area');
        $outlet = $this->outletAccess->activeOutlet(request(), $user);
        $outletId = $dineBill->session?->table?->area?->outlet_id;

        return $outletId === null
            || ! $outlet
            || (int) $outletId === (int) $outlet->id;
    }
}
