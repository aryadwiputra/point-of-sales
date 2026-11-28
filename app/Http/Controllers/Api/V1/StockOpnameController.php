<?php

namespace App\Http\Controllers\Api\V1;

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
use App\Http\Traits\ApiResponder;
use App\Models\StockOpname;
use App\Queries\StockOpnames\StockOpnameQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockOpnameController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly StoreStockOpnameAction $storeStockOpnameAction,
        private readonly UpdateStockOpnameAction $updateStockOpnameAction,
        private readonly StoreStockOpnameItemAction $storeStockOpnameItemAction,
        private readonly UpdateStockOpnameItemAction $updateStockOpnameItemAction,
        private readonly FinalizeStockOpnameAction $finalizeStockOpnameAction,
        private readonly StockOpnameQuery $stockOpnameQuery,
    ) {}

    /**
     * GET /api/v1/stock-opnames
     * Paginated stock opname list.
     */
    public function listOpnames(Request $request): JsonResponse
    {
        $filters = [
            'search' => $request->input('search'),
            'status' => $request->input('status'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'warehouse_id' => $request->input('warehouse_id'),
        ];

        $stockOpnames = $this->stockOpnameQuery
            ->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($stockOpnames);
    }

    /**
     * GET /api/v1/stock-opnames/create
     * Reference warehouses for creating an opname session.
     */
    public function createData(Request $request): JsonResponse
    {
        return $this->ok($this->stockOpnameQuery->createData($request->user()));
    }

    /**
     * POST /api/v1/stock-opnames
     * Create a draft opname session.
     */
    public function storeOpname(StoreStockOpnameRequest $request): JsonResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $request->validated('warehouse_id'));

        $stockOpname = $this->storeStockOpnameAction->execute(
            StockOpnameData::fromArray($request->validated()),
            $request->user(),
        );

        return $this->created($stockOpname->fresh()->load(['warehouse:id,code,name']), 'Sesi stock opname berhasil dibuat.');
    }

    /**
     * GET /api/v1/stock-opnames/{stockOpname}
     * Opname detail with items.
     */
    public function showOpname(Request $request, StockOpname $stockOpname): JsonResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);

        return $this->ok($this->stockOpnameQuery->detail($stockOpname));
    }

    /**
     * PATCH /api/v1/stock-opnames/{stockOpname}
     * Update opname notes.
     */
    public function updateOpname(UpdateStockOpnameRequest $request, StockOpname $stockOpname): JsonResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);

        $this->updateStockOpnameAction->execute(
            $stockOpname,
            StockOpnameData::fromArray($request->validated()),
        );

        return $this->ok($stockOpname->fresh(), 'Catatan stock opname berhasil diperbarui.');
    }

    /**
     * POST /api/v1/stock-opnames/{stockOpname}/items
     * Add a product to the opname session.
     */
    public function storeOpnameItem(StoreStockOpnameItemRequest $request, StockOpname $stockOpname): JsonResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);

        $item = $this->storeStockOpnameItemAction->execute(
            $stockOpname,
            (int) $request->validated('product_id'),
        );

        return $this->created($item->load('product:id,title,sku,barcode'), 'Produk berhasil ditambahkan ke stock opname.');
    }

    /**
     * PATCH /api/v1/stock-opnames/{stockOpname}/items/{item}
     * Record physical stock and difference for an opname item.
     */
    public function updateOpnameItem(
        UpdateStockOpnameItemRequest $request,
        StockOpname $stockOpname,
        $item
    ): JsonResponse {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);

        $item = $this->updateStockOpnameItemAction->execute(
            $stockOpname,
            (int) $item,
            StockOpnameItemData::fromArray($request->validated()),
        );

        return $this->ok($item->fresh(), 'Item stock opname berhasil diperbarui.');
    }

    /**
     * POST /api/v1/stock-opnames/{stockOpname}/finalize
     * Apply stock adjustments and finalize the opname.
     */
    public function finalizeOpname(Request $request, StockOpname $stockOpname): JsonResponse
    {
        $this->stockOpnameQuery->ensureWarehouseAccess($request->user(), $stockOpname->warehouse_id);

        $stockOpname = $this->finalizeStockOpnameAction->execute($stockOpname, $request->user());

        return $this->ok($stockOpname->load(['warehouse:id,code,name', 'items.product:id,title,sku']), 'Stock opname berhasil difinalisasi.');
    }
}
