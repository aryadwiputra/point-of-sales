<?php

namespace App\Queries\Crm;

use App\Models\CustomerCampaign;
use App\Models\Outlet;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class CrmCampaignQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(Request $request, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $outlet = $this->outletAccessService->activeOutlet($request);

        return CustomerCampaign::query()
            ->where(function ($query) use ($outlet) {
                $query->whereNull('outlet_id');
                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->with(['creator:id,name'])
            ->withCount('logs')
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function activeOutlet(Request $request): ?Outlet
    {
        return $this->outletAccessService->activeOutlet($request);
    }

    public function canUse(User $user, ?CustomerCampaign $campaign): bool
    {
        if (! $campaign) {
            return false;
        }

        return Gate::forUser($user)->allows('view', $campaign);
    }

    public function canUseWarehouse(User $user, ?Warehouse $warehouse): bool
    {
        return $this->outletAccessService->canUseWarehouse($user, $warehouse);
    }

    public function loadForShow(CustomerCampaign $campaign): CustomerCampaign
    {
        return $campaign->load([
            'creator:id,name',
            'logs.customer:id,name,no_telp',
            'logs.transaction:id,invoice',
            'logs.receivable:id,invoice,due_date',
        ]);
    }
}
