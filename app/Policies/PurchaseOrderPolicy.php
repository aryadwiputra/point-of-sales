<?php

namespace App\Policies;

use App\Models\PurchaseOrder;
use App\Models\User;
use App\Services\OutletAccessService;

class PurchaseOrderPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, PurchaseOrder $purchaseOrder): bool
    {
        return $this->canAccess($user, $purchaseOrder);
    }

    public function update(User $user, PurchaseOrder $purchaseOrder): bool
    {
        return $this->canAccess($user, $purchaseOrder);
    }

    public function delete(User $user, PurchaseOrder $purchaseOrder): bool
    {
        return $this->canAccess($user, $purchaseOrder);
    }

    public function receive(User $user, PurchaseOrder $purchaseOrder): bool
    {
        return $this->canAccess($user, $purchaseOrder);
    }

    private function canAccess(User $user, PurchaseOrder $purchaseOrder): bool
    {
        $warehouse = $purchaseOrder->warehouse_id ? $purchaseOrder->warehouse : null;

        return $this->outletAccess->canUseWarehouse($user, $warehouse);
    }
}
