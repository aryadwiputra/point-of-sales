<?php

namespace App\Policies;

use App\Models\PriceList;
use App\Models\User;
use App\Services\OutletAccessService;

class PriceListPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, PriceList $priceList): bool
    {
        return $this->canAccess($user, $priceList);
    }

    public function update(User $user, PriceList $priceList): bool
    {
        return $this->canAccess($user, $priceList);
    }

    public function delete(User $user, PriceList $priceList): bool
    {
        return $this->canAccess($user, $priceList);
    }

    private function canAccess(User $user, PriceList $priceList): bool
    {
        $outlet = $this->outletAccess->activeOutlet(request(), $user);

        return $priceList->outlet_id === null
            || ($outlet && (int) $priceList->outlet_id === (int) $outlet->id);
    }
}
