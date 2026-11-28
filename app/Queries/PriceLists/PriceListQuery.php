<?php

namespace App\Queries\PriceLists;

use App\Models\Outlet;
use App\Models\PriceList;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

class PriceListQuery
{
    public function forOutlet(?Outlet $outlet): Collection
    {
        return PriceList::withCount('items')
            ->whereNull('outlet_id')
            ->when($outlet, fn ($query) => $query->orWhere('outlet_id', $outlet->id))
            ->orderBy('priority')
            ->get();
    }

    public function canUse(User $user, PriceList $priceList): bool
    {
        return Gate::forUser($user)->allows('view', $priceList);
    }
}
