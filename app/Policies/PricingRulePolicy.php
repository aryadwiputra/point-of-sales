<?php

namespace App\Policies;

use App\Models\PricingRule;
use App\Models\User;
use App\Services\OutletAccessService;

class PricingRulePolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, PricingRule $pricingRule): bool
    {
        return $this->canAccess($user, $pricingRule);
    }

    public function update(User $user, PricingRule $pricingRule): bool
    {
        return $this->canAccess($user, $pricingRule);
    }

    public function delete(User $user, PricingRule $pricingRule): bool
    {
        return $this->canAccess($user, $pricingRule);
    }

    private function canAccess(User $user, PricingRule $pricingRule): bool
    {
        $outlet = $this->outletAccess->activeOutlet(request(), $user);

        return $pricingRule->outlet_id === null
            || ($outlet && (int) $pricingRule->outlet_id === (int) $outlet->id);
    }
}
