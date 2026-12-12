<?php

namespace App\Http\Controllers\Apps;

use App\Actions\StockOpname\FinalizeStockOpnameAction;
use App\Actions\StockOpname\StoreStockOpnameAction;
use App\Actions\StockOpname\StoreStockOpnameItemAction;
use App\Actions\StockOpname\UpdateStockOpnameAction;
use App\Actions\StockOpname\UpdateStockOpnameItemAction;
use App\Data\StockOpname\StockOpnameData;
use App\Data\StockOpname\StockOpnameItemData;
use App\Http\Controllers\Controller;
use App\Http\Requests\StockOpname\StoreStockOpnameItemRequest;
use App\Http\Requests\StockOpname\StoreStockOpnameRequest;
use App\Http\Requests\StockOpname\UpdateStockOpnameItemRequest;
use App\Http\Requests\StockOpname\UpdateStockOpnameRequest;
use App\Models\Product;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Queries\StockOpnames\StockOpnameQuery;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockOpnameController extends Controller
{
    public function __construct(
        protected readonly StoreStockOpnameAction $storeStockOpnameAction,
        protected readonly UpdateStockOpnameAction $updateStockOpnameAction,
        protected readonly StoreStockOpnameItemAction $storeStockOpnameItemAction,
        protected readonly UpdateStockOpnameItemAction $updateStockOpnameItemAction,
        protected readonly FinalizeStockOpnameAction $finalizeStockOpnameAction,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly StockOpnameQuery $stockOpnameQuery
    ) {}

    public function index(Request $request): Response
    {
        $filters = [
            'search' => $request->input('search'),
            'status' => $request->input('status'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'warehouse_id' => $request->input('warehouse_id'),
        ];

        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $stockOpnames = StockOpname::query()
            ->whereIn('warehouse_id', $warehouseIds)
            ->with(['creator:id,name', 'finalizer:id,name', 'warehouse:id,code,name'])
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($builder) use ($search) {
                    $builder
                        ->where('code', 'like', '%'.$search.'%')
                        ->orWhere('notes', 'like', '%'.$search.'%');
                });
            })
            ->withStatus($filters['status'])
            ->createdBetween($filters['date_from'], $filters['date_to'])
            ->forWarehouse($filters['warehouse_id'])
            ->withCount('items')
            ->latest()
            ->paginate($this->perPage())->withQueryString()
            ->withQueryString();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockOpnames/Index'), [
            'stockOpnames' => $stockOpnames,
            'filters' => $filters,
            'warehouses' => $this->outletAccessService->warehousesFor($request->user()),
        ]);
    }

    public function create(): Response
    {
        $warehouses = $this->outletAccessService->warehousesFor(request()->user());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockOpnames/Create'), [
            'warehouses' => $warehouses,
        ]);
    }

    public function store(StoreStockOpnameRequest $request): RedirectResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $request->validated('warehouse_id'));

        $stockOpname = $this->storeStockOpnameAction->execute(
            StockOpnameData::fromArray($request->validated()),
            $request->user(),
        );

        return to_route('stock-opnames.show', $stockOpname);
    }

    public function show(Request $request, StockOpname $stockOpname): Response
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);
        $stockOpname->load([
            'creator:id,name',
            'finalizer:id,name',
            'items.product.category:id,name',
        ]);

        $productFilters = [
            'search' => $request->input('product_search', ''),
        ];

        $selectedProductIds = $stockOpname->items->pluck('product_id');

        $availableProducts = blank($productFilters['search'])
            ? collect()
            : Product::query()
                ->with('category:id,name')
                ->where(function ($builder) use ($productFilters) {
                    $builder
                        ->where('title', 'like', '%'.$productFilters['search'].'%')
                        ->orWhere('barcode', 'like', '%'.$productFilters['search'].'%')
                        ->orWhere('sku', 'like', '%'.$productFilters['search'].'%');
                })
                ->whereNotIn('id', $selectedProductIds)
                ->orderBy('title')
                ->limit(20)
                ->get()
                ->map(function ($product) use ($stockOpname) {
                    $pivotStock = 0;
                    if ($stockOpname->warehouse_id) {
                        $wh = $product->warehouses()->where('warehouse_id', $stockOpname->warehouse_id)->first();
                        $pivotStock = $wh?->pivot->stock ?? 0;
                    }

                    return [
                        ...$product->toArray(),
                        'warehouse_stock' => $pivotStock,
                    ];
                });

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockOpnames/Show'), [
            'stockOpname' => $stockOpname,
            'availableProducts' => $availableProducts,
            'productFilters' => $productFilters,
        ]);
    }

    public function update(UpdateStockOpnameRequest $request, StockOpname $stockOpname): RedirectResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id, 'update');

        $this->updateStockOpnameAction->execute(
            $stockOpname,
            StockOpnameData::fromArray($request->validated()),
        );

        return back()->with('success', 'Catatan stock opname berhasil diperbarui.');
    }

    public function storeItem(StoreStockOpnameItemRequest $request, StockOpname $stockOpname): RedirectResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id, 'update');

        $this->storeStockOpnameItemAction->execute(
            $stockOpname,
            (int) $request->validated('product_id'),
        );

        return back()->with('success', 'Produk berhasil ditambahkan ke stock opname.');
    }

    public function updateItem(
        UpdateStockOpnameItemRequest $request,
        StockOpname $stockOpname,
        StockOpnameItem $item
    ): RedirectResponse {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id, 'update');

        $this->updateStockOpnameItemAction->execute(
            $stockOpname,
            $item,
            StockOpnameItemData::fromArray($request->validated()),
        );

        return back()->with('success', 'Item stock opname berhasil diperbarui.');
    }

    public function finalize(Request $request, StockOpname $stockOpname): RedirectResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id, 'finalize');

        $this->finalizeStockOpnameAction->execute($stockOpname, $request->user());

        return back()->with('success', 'Stock opname berhasil difinalisasi.');
    }
}
