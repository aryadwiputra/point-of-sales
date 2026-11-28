<?php

namespace App\Policies;

use App\Models\CustomerCampaign;
use App\Models\User;
use App\Services\OutletAccessService;

class CustomerCampaignPolicy
{
    public function __construct(protected readonly OutletAccessService $outletAccess) {}

    public function view(User $user, CustomerCampaign $campaign): bool
    {
        return $this->canAccess($user, $campaign);
    }

    public function update(User $user, CustomerCampaign $campaign): bool
    {
        return $this->canAccess($user, $campaign);
    }

    public function delete(User $user, CustomerCampaign $campaign): bool
    {
        return $this->canAccess($user, $campaign);
    }

    public function process(User $user, CustomerCampaign $campaign): bool
    {
        return $this->canAccess($user, $campaign);
    }

    public function cancel(User $user, CustomerCampaign $campaign): bool
    {
        return $this->canAccess($user, $campaign);
    }

    private function canAccess(User $user, CustomerCampaign $campaign): bool
    {
        if ($campaign->outlet_id === null) {
            return true;
        }

        if ($user->isSuperAdmin()) {
            return true;
        }

        return $this->outletAccess->accessibleOutlets($user)
            ->pluck('id')
            ->contains((int) $campaign->outlet_id);
    }
}
