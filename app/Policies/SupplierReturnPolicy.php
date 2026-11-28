<?php

namespace App\Policies;

use App\Models\SupplierReturn;
use App\Models\User;
use App\Services\OutletAccessService;

class SupplierReturnPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, SupplierReturn $supplierReturn): bool
    {
        return $this->canAccess($user, $supplierReturn);
    }

    public function update(User $user, SupplierReturn $supplierReturn): bool
    {
        return $this->canAccess($user, $supplierReturn);
    }

    public function delete(User $user, SupplierReturn $supplierReturn): bool
    {
        return $this->canAccess($user, $supplierReturn);
    }

    private function canAccess(User $user, SupplierReturn $supplierReturn): bool
    {
        $warehouse = $supplierReturn->warehouse_id
            ? $supplierReturn->warehouse()->first()
            : null;

        return $this->outletAccess->canUseWarehouse($user, $warehouse);
    }
}
