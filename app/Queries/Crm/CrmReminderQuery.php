<?php

namespace App\Queries\Crm;

use App\Models\Outlet;
use App\Services\CrmAutomationService;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class CrmReminderQuery
{
    public function __construct(
        private readonly CrmAutomationService $crmAutomationService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(Request $request, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $includeLegacy = Outlet::active()->count() <= 1;
        $outletIds = $request->user()->isSuperAdmin()
            ? null
            : $this->outletAccessService->accessibleOutlets($request->user())->pluck('id')->all();

        return $this->crmAutomationService->reminderCampaignsQuery()
            ->when($outletIds !== null, function ($query) use ($outletIds, $includeLegacy) {
                $query->where(function ($query) use ($outletIds, $includeLegacy) {
                    $query->whereIn('outlet_id', $outletIds);
                    if ($includeLegacy) {
                        $query->orWhereNull('outlet_id');
                    }
                });
            })
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->paginate($perPage)
            ->withQueryString();
    }
}
