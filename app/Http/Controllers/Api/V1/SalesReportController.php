<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Models\Customer;
use App\Models\User;
use App\Queries\Reports\SalesReportQuery;
use App\Services\OutletAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalesReportController extends Controller
{
    use ApiResponder;

    public function __construct(
        protected readonly SalesReportQuery $salesReportQuery,
        protected readonly OutletAccessService $outletAccessService,
    ) {}

    /**
     * GET /api/v1/reports/sales
     */
    public function sales(Request $request): JsonResponse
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
            'invoice' => $request->input('invoice'),
            'cashier_id' => $request->input('cashier_id'),
            'customer_id' => $request->input('customer_id'),
            'warehouse_id' => $warehouseIds->contains((int) $request->input('warehouse_id')) ? $request->input('warehouse_id') : null,
        ];

        $report = $this->salesReportQuery->reportData($filters, $warehouseIds);

        return $this->ok([
            'transactions' => $report['transactions'],
            'summary' => $report['summary'],
            'filters' => $filters,
            'cashiers' => User::select('id', 'name')->orderBy('name')->get(),
            'customers' => Customer::select('id', 'name')->orderBy('name')->get(),
            'warehouses' => $this->outletAccessService->warehousesFor($request->user()),
        ]);
    }
}
