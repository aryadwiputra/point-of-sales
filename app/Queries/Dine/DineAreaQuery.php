<?php

namespace App\Queries\Dine;

use App\Models\DineArea;
use App\Models\Outlet;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class DineAreaQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function listForRequest(Request $request): Collection
    {
        $outlet = $this->outletAccessService->activeOutlet($request);

        return DineArea::with('tables')
            ->where(function ($query) use ($outlet) {
                $query->whereNull('outlet_id');
                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->orderBy('sort_order')
            ->get();
    }

    public function activeOutlet(Request $request): ?Outlet
    {
        return $this->outletAccessService->activeOutlet($request);
    }

    public function owns(User $user, DineArea $area): bool
    {
        return Gate::forUser($user)->allows('view', $area);
    }
}
