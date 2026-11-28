<?php

namespace App\Policies;

use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Models\User;
use App\Services\OutletAccessService;

class SalesReturnPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, SalesReturn $salesReturn): bool
    {
        return $this->canAccessTransaction($user, $salesReturn->transaction);
    }

    public function create(User $user, Transaction|SalesReturn $target): bool
    {
        $transaction = $target instanceof SalesReturn ? $target->transaction : $target;

        return $this->canAccessTransaction($user, $transaction);
    }

    public function update(User $user, SalesReturn $salesReturn): bool
    {
        return $this->canAccessTransaction($user, $salesReturn->transaction);
    }

    public function complete(User $user, SalesReturn $salesReturn): bool
    {
        return $this->canAccessTransaction($user, $salesReturn->transaction);
    }

    private function canAccessTransaction(User $user, ?Transaction $transaction): bool
    {
        if (! $transaction) {
            return $user->isSuperAdmin()
                && $this->outletAccess->canUseWarehouse($user, null);
        }

        if (! $user->isSuperAdmin() && (int) $transaction->cashier_id !== (int) $user->id) {
            return false;
        }

        $warehouse = $transaction->warehouse_id ? $transaction->warehouse : null;

        return $this->outletAccess->canUseWarehouse($user, $warehouse);
    }
}
