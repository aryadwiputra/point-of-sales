<?php

namespace App\Queries\CustomerSegments;

use App\Models\Customer;
use App\Models\CustomerSegment;
use App\Services\CustomerSegmentationService;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class CustomerSegmentQuery
{
    public function __construct(
        private readonly CustomerSegmentationService $segmentationService,
    ) {}

    public function paginate(Request $request, int $perPage = 10): LengthAwarePaginator
    {
        $this->segmentationService->ensureDefaultAutoSegments();

        return CustomerSegment::query()
            ->withCount('memberships')
            ->when($request->input('search'), fn ($query, $search) => $query->where('name', 'like', '%'.$search.'%'))
            ->when($request->input('type'), fn ($query, $type) => $query->where('type', $type))
            ->orderBy('type')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function showData(CustomerSegment $customerSegment): array
    {
        $customerSegment->load([
            'memberships.customer' => fn ($query) => $query->select('id', 'name', 'no_telp', 'is_loyalty_member', 'loyalty_tier', 'last_purchase_at'),
        ]);

        return [
            'segment' => [
                ...$customerSegment->toArray(),
                'stats' => $this->segmentationService->segmentStats($customerSegment),
                'memberships' => $customerSegment->memberships
                    ->sortByDesc('matched_at')
                    ->values()
                    ->map(fn ($membership) => [
                        'id' => $membership->id,
                        'source' => $membership->source,
                        'matched_at' => optional($membership->matched_at)?->toIso8601String(),
                        'customer' => $membership->customer ? [
                            'id' => $membership->customer->id,
                            'name' => $membership->customer->name,
                            'no_telp' => $membership->customer->no_telp,
                            'is_loyalty_member' => (bool) $membership->customer->is_loyalty_member,
                            'loyalty_tier' => $membership->customer->loyalty_tier,
                            'last_purchase_at' => optional($membership->customer->last_purchase_at)?->toIso8601String(),
                        ] : null,
                    ])
                    ->all(),
            ],
            'customers' => Customer::query()
                ->orderBy('name')
                ->get(['id', 'name', 'no_telp', 'is_loyalty_member', 'loyalty_tier']),
        ];
    }
}
