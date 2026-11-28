<?php

namespace App\Queries\Dine;

use App\Models\DineOrder;
use App\Models\Outlet;
use App\Services\OutletAccessService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class DineOrderQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function listForRequest(Request $request): Collection
    {
        $includeLegacy = Outlet::active()->count() <= 1;
        $outletIds = $request->user()->isSuperAdmin()
            ? null
            : $this->outletAccessService->accessibleOutlets($request->user())->pluck('id')->all();

        return DineOrder::with(['table.area', 'session.table', 'items.product', 'items.bill'])
            ->whereIn('status', [
                DineOrder::STATUS_SUBMITTED,
                DineOrder::STATUS_ACCEPTED,
                DineOrder::STATUS_COMPLETED,
                DineOrder::STATUS_CANCELLED,
            ])
            ->when($outletIds !== null, function ($query) use ($outletIds, $includeLegacy) {
                $query->where(function ($query) use ($outletIds, $includeLegacy) {
                    $query->whereHas('table.area', fn ($area) => $area->whereIn('outlet_id', $outletIds));
                    if ($includeLegacy) {
                        $query->orWhereHas('table.area', fn ($area) => $area->whereNull('outlet_id'));
                    }
                });
            })
            ->latest()
            ->get();
    }

    public function ensureOutletAccess(Request $request, DineOrder $dineOrder): void
    {
        abort_unless(Gate::forUser($request->user())->allows('view', $dineOrder), 404);
    }
}
