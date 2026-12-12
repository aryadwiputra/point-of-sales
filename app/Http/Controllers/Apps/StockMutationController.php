<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Queries\StockMutations\StockMutationQuery;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockMutationController extends Controller
{
    public function __construct(
        protected readonly OutletAccessService $outletAccessService,
        protected readonly StockMutationQuery $stockMutationQuery,
    ) {}

    public function index(Request $request): Response
    {
        $filters = [
            'product_id' => $request->input('product_id'),
            'mutation_type' => $request->input('mutation_type'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'warehouse_id' => $request->input('warehouse_id'),
        ];

        $stockMutations = $this->stockMutationQuery
            ->paginate($request->user(), $filters, $this->perPage());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockMutations/Index'), [
            'stockMutations' => $stockMutations,
            'products' => Product::query()->orderBy('title')->get(['id', 'title', 'barcode', 'sku']),
            'warehouses' => $this->outletAccessService->warehousesFor($request->user()),
            'filters' => $filters,
        ]);
    }
}
