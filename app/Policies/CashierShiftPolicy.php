<?php

namespace App\Policies;

use App\Models\CashierShift;
use App\Models\User;
use App\Services\CashierShiftService;

class CashierShiftPolicy
{
    public function __construct(protected readonly CashierShiftService $shiftService) {}

    public function view(User $user, CashierShift $cashierShift): bool
    {
        return $this->shiftService
            ->visibleToUser(CashierShift::query()->whereKey($cashierShift->getKey()), $user)
            ->exists();
    }

    public function close(User $user, CashierShift $cashierShift): bool
    {
        return $this->view($user, $cashierShift)
            && $this->canForceClose($user, $cashierShift);
    }

    public function cashMovement(User $user, CashierShift $cashierShift): bool
    {
        return $this->view($user, $cashierShift)
            && $this->canForceClose($user, $cashierShift);
    }

    private function canForceClose(User $user, CashierShift $cashierShift): bool
    {
        return (int) $cashierShift->user_id === (int) $user->id
            || $user->isSuperAdmin()
            || $user->hasPermissionTo('cashier-shifts-force-close');
    }
}
