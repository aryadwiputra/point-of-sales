<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\User;
use App\Queries\Reports\MarketingInsightsQuery;
use App\Queries\Reports\SalesInsightsQuery;
use App\Queries\Reports\StockReportQuery;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AdvancedSalesInsightsController extends Controller
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
        private readonly SalesInsightsQuery $salesInsightsQuery,
        private readonly StockReportQuery $stockReportQuery,
        private readonly MarketingInsightsQuery $marketingInsightsQuery,
    ) {}

    public function index(Request $request)
    {
        return Inertia::render('Dashboard/Reports/Insights', $this->reportData($request));
    }

    public function reportData(Request $request): array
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
            'cashiers' => User::select('id', 'name')->orderBy('name')->get(),
            'customers' => Customer::select('id', 'name')->orderBy('name')->get(),
            'categories' => Category::select('id', 'name')->orderBy('name')->get(),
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
}
