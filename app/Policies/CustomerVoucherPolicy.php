<?php

namespace App\Policies;

use App\Models\CustomerVoucher;
use App\Models\User;
use App\Services\OutletAccessService;

class CustomerVoucherPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, CustomerVoucher $customerVoucher): bool
    {
        return $this->canAccess($user, $customerVoucher);
    }

    public function update(User $user, CustomerVoucher $customerVoucher): bool
    {
        return $this->canAccess($user, $customerVoucher);
    }

    public function delete(User $user, CustomerVoucher $customerVoucher): bool
    {
        return $this->canAccess($user, $customerVoucher);
    }

    private function canAccess(User $user, CustomerVoucher $customerVoucher): bool
    {
        $outlet = $this->outletAccess->activeOutlet(request(), $user);

        return $customerVoucher->outlet_id === null
            || ($outlet && (int) $customerVoucher->outlet_id === (int) $outlet->id);
    }
}
