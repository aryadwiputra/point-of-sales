<?php

namespace App\Policies;

use App\Models\StockOpname;
use App\Models\User;
use App\Services\OutletAccessService;

class StockOpnamePolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, StockOpname $stockOpname): bool
    {
        return $this->canAccess($user, $stockOpname);
    }

    public function update(User $user, StockOpname $stockOpname): bool
    {
        return $this->canAccess($user, $stockOpname);
    }

    public function finalize(User $user, StockOpname $stockOpname): bool
    {
        return $this->canAccess($user, $stockOpname);
    }

    private function canAccess(User $user, StockOpname $stockOpname): bool
    {
        $warehouse = $stockOpname->warehouse_id ? $stockOpname->warehouse : null;

        return $this->outletAccess->canUseWarehouse($user, $warehouse);
    }
}
