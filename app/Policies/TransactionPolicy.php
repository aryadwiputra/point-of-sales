<?php

namespace App\Policies;

use App\Models\Transaction;
use App\Models\User;
use App\Services\OutletAccessService;

class TransactionPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, Transaction $transaction): bool
    {
        return $this->canAccess($user, $transaction);
    }

    public function print(User $user, Transaction $transaction): bool
    {
        return $this->canAccess($user, $transaction);
    }

    public function refund(User $user, Transaction $transaction): bool
    {
        return $this->canAccess($user, $transaction);
    }

    private function canAccess(User $user, Transaction $transaction): bool
    {
        $warehouse = $transaction->warehouse_id ? $transaction->warehouse : null;

        return $this->outletAccess->canUseWarehouse($user, $warehouse);
    }
}
