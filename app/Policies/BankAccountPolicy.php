<?php

namespace App\Policies;

use App\Models\BankAccount;
use App\Models\User;
use App\Services\OutletAccessService;

class BankAccountPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, BankAccount $bankAccount): bool
    {
        return $this->canAccess($user, $bankAccount);
    }

    public function update(User $user, BankAccount $bankAccount): bool
    {
        return $this->canAccess($user, $bankAccount);
    }

    public function delete(User $user, BankAccount $bankAccount): bool
    {
        return $this->canAccess($user, $bankAccount);
    }

    private function canAccess(User $user, BankAccount $bankAccount): bool
    {
        return BankAccount::forOutlet($this->outletAccess->activeOutlet(request(), $user))
            ->whereKey($bankAccount->id)
            ->exists();
    }
}
