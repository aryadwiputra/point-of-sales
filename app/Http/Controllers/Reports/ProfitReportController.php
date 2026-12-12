<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\User;
use App\Queries\Reports\ProfitReportQuery;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProfitReportController extends Controller
{
    public function __construct(
        private readonly ProfitReportQuery $profitReportQuery,
    ) {}

    public function index(Request $request, OutletAccessService $outletAccessService)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Reports/Profit'), $this->reportData($request, $outletAccessService));
    }

    public function reportData(Request $request, OutletAccessService $outletAccessService): array
    {
        $warehouseIds = $outletAccessService->warehousesFor($request->user())->pluck('id');
        $activeOutlet = $outletAccessService->activeOutlet($request);
        if ($activeOutlet) {
            $warehouseIds = $outletAccessService->warehousesFor($request->user())
                ->where('outlet_id', $activeOutlet->id)
                ->pluck('id');
        }
        $filters = [
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'invoice' => $request->input('invoice'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'warehouse_id' => $warehouseIds->contains((int) $request->input('warehouse_id')) ? $request->input('warehouse_id') : null,
        ];

        $report = $this->profitReportQuery->reportData($filters, $warehouseIds);

        return [
            'transactions' => $report['transactions'],
            'summary' => $report['summary'],
            'filters' => $filters,
            'cashiers' => User::select('id', 'name')->orderBy('name')->get(),
            'customers' => Customer::select('id', 'name')->orderBy('name')->get(),
            'warehouses' => $outletAccessService->warehousesFor($request->user()),
        ];
    }
}
