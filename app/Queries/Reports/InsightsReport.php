<?php

namespace App\Queries\Reports;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

/**
 * Single source for the advanced-sales-insights payload (web Inertia page and
 * mobile API). Runs ~13 grouped aggregate scans, so the computed block is
 * kept in a short read-through cache keyed by the effective filter scope.
 */
class InsightsReport
{
    /**
     * Reports tolerate seconds of staleness; this keeps the page fast without
     * making new sales invisible for long.
     */
    private const CACHE_TTL_SECONDS = 60;

    public function __construct(
        private readonly OutletAccessService $outletAccessService,
        private readonly SalesInsightsQuery $salesInsightsQuery,
        private readonly StockReportQuery $stockReportQuery,
        private readonly MarketingInsightsQuery $marketingInsightsQuery,
    ) {}

    public function forRequest(Request $request): array
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $activeOutlet = $this->outletAccessService->activeOutlet($request);
        if ($activeOutlet) {
            $warehouseIds = $this->outletAccessService->warehousesFor($request->user())
                ->where('outlet_id', $activeOutlet->id)
                ->pluck('id');
        }

        $filters = [
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'category_id' => $request->input('category_id'),
            'warehouse_ids' => $warehouseIds,
            'include_legacy' => Outlet::active()->count() <= 1,
        ];

        return [
            'filters' => $filters,
            // Dropdown lists stay live (cheap queries) so newly added rows appear.
            'cashiers' => User::select('id', 'name')->orderBy('name')->get(),
            'customers' => Customer::select('id', 'name')->orderBy('name')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
            ...$this->cachedPayload($request, $filters, $activeOutlet, $warehouseIds),
        ];
    }

    private function cachedPayload(
        Request $request,
        array $filters,
        ?Outlet $activeOutlet,
        Collection $warehouseIds
    ): array {
        // Tests must see deterministic, fresh data; never serve them a cache hit.
        if (app()->environment('testing')) {
            return $this->compute($filters, $activeOutlet);
        }

        return Cache::remember(
            $this->cacheKey($request, $filters, $activeOutlet, $warehouseIds),
            self::CACHE_TTL_SECONDS,
            fn () => $this->compute($filters, $activeOutlet),
        );
    }

    private function compute(array $filters, ?Outlet $activeOutlet): array
    {
        return [
            'summary' => $this->salesInsightsQuery->summary($filters),
            'salesByHour' => $this->salesInsightsQuery->salesByHour($filters),
            'salesByDay' => $this->salesInsightsQuery->salesByDay($filters),
            'topSellingProducts' => $this->salesInsightsQuery->topSellingProducts($filters),
            'lowPerformingProducts' => $this->salesInsightsQuery->lowPerformingProducts($filters),
            'marginByProduct' => $this->salesInsightsQuery->marginByProduct($filters),
            'marginByCategory' => $this->salesInsightsQuery->marginByCategory($filters),
            'cashierPerformance' => $this->salesInsightsQuery->cashierPerformance($filters),
            'repeatCustomerMetrics' => $this->salesInsightsQuery->repeatCustomerMetrics($filters),
            'stockCoverage' => $this->stockReportQuery->stockCoverage($filters),
            'promoMonitor' => $this->marketingInsightsQuery->promoMonitor($activeOutlet?->id),
            'loyaltyPerformance' => $this->marketingInsightsQuery->loyaltyPerformance($filters, $activeOutlet?->id),
            'crmOperations' => $this->marketingInsightsQuery->crmOperations($filters, $activeOutlet?->id),
        ];
    }

    private function cacheKey(
        Request $request,
        array $filters,
        ?Outlet $activeOutlet,
        Collection $warehouseIds
    ): string {
        return 'reports:insights:'.md5(json_encode([
            'user' => $request->user()?->id,
            'outlet' => $activeOutlet?->id,
            'warehouses' => $warehouseIds->map(fn ($id) => (int) $id)->sort()->values()->all(),
            'start_date' => $filters['start_date'],
            'end_date' => $filters['end_date'],
            'cashier_id' => $filters['cashier_id'],
            'customer_id' => $filters['customer_id'],
            'category_id' => $filters['category_id'],
            'include_legacy' => (bool) $filters['include_legacy'],
        ]));
    }
}
