<?php

namespace App\Queries\Members;

use App\Http\Requests\Member\SaveMemberRequest;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\Transaction;
use App\Services\CustomerSegmentationService;
use App\Services\LoyaltyService;
use Illuminate\Http\Request;
use Laravolt\Indonesia\Models\City;
use Laravolt\Indonesia\Models\District;
use Laravolt\Indonesia\Models\Province;
use Laravolt\Indonesia\Models\Village;

class MemberQuery
{
    public function __construct(
        private readonly LoyaltyService $loyaltyService,
        private readonly CustomerSegmentationService $segmentationService,
    ) {}

    public function indexData(Request $request, int $perPage = 10): array
    {
        $status = $request->string('status')->value() ?: 'active';
        $search = trim((string) $request->string('search')->value());
        $tier = trim((string) $request->string('tier')->value());

        $baseQuery = Customer::query()
            ->where(function ($query) {
                $query
                    ->where('is_loyalty_member', true)
                    ->orWhereNotNull('member_code');
            })
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($customerQuery) use ($search) {
                    $customerQuery
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('member_code', 'like', "%{$search}%");
                });
            })
            ->when($tier !== '', function ($query) use ($tier) {
                $query->where('loyalty_tier', $tier);
            })
            ->when($status === 'active', function ($query) {
                $query->where('is_loyalty_member', true);
            })
            ->when($status === 'inactive', function ($query) {
                $query
                    ->where('is_loyalty_member', false)
                    ->whereNotNull('member_code');
            });

        $members = (clone $baseQuery)
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $summaryQuery = Customer::query()
            ->where(function ($query) {
                $query
                    ->where('is_loyalty_member', true)
                    ->orWhereNotNull('member_code');
            });

        $memberRevenue = (int) Transaction::query()
            ->whereIn('customer_id', (clone $summaryQuery)->pluck('id'))
            ->sum('grand_total');

        $repeatMembers = (clone $summaryQuery)
            ->where('loyalty_transaction_count', '>', 1)
            ->count();

        $totalMembers = (clone $summaryQuery)->count();
        $activeMembers = (clone $summaryQuery)->where('is_loyalty_member', true)->count();
        $topMember = (clone $summaryQuery)
            ->orderByDesc('loyalty_total_spent')
            ->first(['id', 'name', 'loyalty_total_spent']);

        return [
            'members' => $members,
            'filters' => [
                'search' => $search,
                'tier' => $tier,
                'status' => $status,
            ],
            'tier_options' => $this->loyaltyService->tierOptions(),
            'summary' => [
                'total_members' => $totalMembers,
                'active_members' => $activeMembers,
                'member_revenue' => $memberRevenue,
                'repeat_members' => $repeatMembers,
                'repeat_rate' => $totalMembers > 0 ? round(($repeatMembers / $totalMembers) * 100, 1) : 0,
                'top_member' => $topMember ? [
                    'id' => $topMember->id,
                    'name' => $topMember->name,
                    'total_spent' => (int) $topMember->loyalty_total_spent,
                ] : null,
            ],
        ];
    }

    public function tierOptions(): array
    {
        return $this->loyaltyService->tierOptions();
    }

    public function showData(Customer $member): array
    {
        $member->load('segments');

        $rewardHistory = $member->loyaltyPointHistories()
            ->latest()
            ->limit(15)
            ->get()
            ->map(fn ($history) => [
                'id' => $history->id,
                'type' => $history->type,
                'points_delta' => (int) $history->points_delta,
                'amount_delta' => (int) $history->amount_delta,
                'balance_after' => (int) $history->balance_after,
                'reference' => $history->reference,
                'notes' => $history->notes,
                'created_at' => optional($history->created_at)?->format('d M Y H:i'),
            ]);

        $vouchers = $member->vouchers()
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (CustomerVoucher $voucher) => $this->loyaltyService->serializeVoucher($voucher) + [
                'is_active' => (bool) $voucher->is_active,
                'is_used' => (bool) $voucher->is_used,
            ]);

        return [
            'member' => $member,
            'segments' => $this->segmentationService->serializeCustomerSegments($member),
            'stats' => $this->buildStats($member),
            'recent_transactions' => $this->recentTransactions($member),
            'frequent_products' => $this->frequentProducts($member),
            'reward_history' => $rewardHistory,
            'vouchers' => $vouchers,
        ];
    }

    public function createPayload(SaveMemberRequest $request): array
    {
        $validated = $request->validated();
        $regionPayload = $this->resolveRegionPayload($validated);

        return [
            ...$this->memberPayloadFromRequest($request),
            ...$regionPayload,
            'name' => $validated['name'],
            'no_telp' => $validated['no_telp'],
            'address' => $validated['address'],
        ];
    }

    public function updatePayload(SaveMemberRequest $request, Customer $member): array
    {
        $validated = $request->validated();
        $regionPayload = $this->resolveRegionPayload($validated);

        return [
            ...$this->memberPayloadFromRequest($request, $member),
            ...$regionPayload,
            'name' => $validated['name'],
            'no_telp' => $validated['no_telp'],
            'address' => $validated['address'],
        ];
    }

    protected function resolveRegionPayload(array $validated): array
    {
        $province = Province::where('code', $validated['province_id'])->first();
        $regency = City::where('code', $validated['regency_id'])->first();
        $district = District::where('code', $validated['district_id'])->first();
        $village = Village::where('code', $validated['village_id'])->first();

        return [
            'province_id' => $validated['province_id'],
            'province_name' => $province?->name,
            'regency_id' => $validated['regency_id'],
            'regency_name' => $regency?->name,
            'district_id' => $validated['district_id'],
            'district_name' => $district?->name,
            'village_id' => $validated['village_id'],
            'village_name' => $village?->name,
        ];
    }

    protected function memberPayloadFromRequest(Request $request, ?Customer $customer = null): array
    {
        $isMember = $request->boolean('is_loyalty_member', true);
        $existingTier = $customer?->loyalty_tier ?? LoyaltyService::TIER_REGULAR;
        $requestedTier = $request->input('loyalty_tier', $existingTier);

        if ($isMember) {
            return [
                'is_loyalty_member' => true,
                'member_code' => $customer?->member_code ?? $this->loyaltyService->issueMemberCode(),
                'loyalty_tier' => $requestedTier,
                'loyalty_member_since' => $customer?->loyalty_member_since ?? now(),
            ];
        }

        return [
            'is_loyalty_member' => false,
            'member_code' => $customer?->member_code,
            'loyalty_tier' => $customer?->loyalty_tier ?? $requestedTier,
            'loyalty_member_since' => $customer?->loyalty_member_since,
        ];
    }

    protected function buildStats(Customer $customer)
    {
        return Transaction::where('customer_id', $customer->id)
            ->selectRaw('
                COUNT(*) as total_transactions,
                SUM(grand_total) as total_spent,
                MAX(created_at) as last_visit
            ')
            ->first();
    }

    protected function recentTransactions(Customer $customer)
    {
        return Transaction::where('customer_id', $customer->id)
            ->select('id', 'invoice', 'grand_total', 'payment_method', 'created_at')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($transaction) => [
                'id' => $transaction->id,
                'invoice' => $transaction->invoice,
                'total' => $transaction->grand_total,
                'payment_method' => $transaction->payment_method,
                'date' => $transaction->created_at?->toISOString(),
            ]);
    }

    protected function frequentProducts(Customer $customer)
    {
        return Transaction::where('customer_id', $customer->id)
            ->join('transaction_details', 'transactions.id', '=', 'transaction_details.transaction_id')
            ->join('products', 'transaction_details.product_id', '=', 'products.id')
            ->selectRaw('products.id, products.title, SUM(transaction_details.qty) as total_qty')
            ->groupBy('products.id', 'products.title')
            ->orderByDesc('total_qty')
            ->limit(3)
            ->get();
    }
}
