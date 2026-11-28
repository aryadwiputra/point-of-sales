<?php

namespace App\Queries\StockTransfers;

use App\Models\Product;
use App\Models\StockTransfer;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Pagination\LengthAwarePaginator;

class StockTransferQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');

        return StockTransfer::with([
            'sourceWarehouse:id,code,name',
            'destinationWarehouse:id,code,name',
            'creator:id,name',
        ])->where(function ($query) use ($warehouseIds) {
            $query->whereIn('source_warehouse_id', $warehouseIds)
                ->orWhereIn('destination_warehouse_id', $warehouseIds);
        })->withCount('items')
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    public function createData(User $user): array
    {
        return [
            'warehouses' => $this->outletAccessService->warehousesFor($user),
            'products' => Product::orderBy('title')->get(['id', 'title', 'sku', 'stock']),
        ];
    }

    public function transferDetail(StockTransfer $stockTransfer): array
    {
        $stockTransfer->load([
            'sourceWarehouse:id,code,name',
            'destinationWarehouse:id,code,name',
            'items.product:id,title,sku',
            'creator:id,name',
        ]);

        return $stockTransfer->toArray();
    }

    public function ensureCanView(User $user, StockTransfer $stockTransfer): void
    {
        abort_unless($this->canUseBothWarehouses($user, $stockTransfer), 404);
    }

    public function ensureCanSend(User $user, StockTransfer $stockTransfer): void
    {
        abort_unless($this->outletAccessService->canUseWarehouse($user, $stockTransfer->sourceWarehouse), 404);
    }

    public function ensureCanReceive(User $user, StockTransfer $stockTransfer): void
    {
        abort_unless($this->outletAccessService->canUseWarehouse($user, $stockTransfer->destinationWarehouse), 404);
    }

    public function ensureCanCancel(User $user, StockTransfer $stockTransfer): void
    {
        abort_unless($this->canUseBothWarehouses($user, $stockTransfer), 404);
    }

    private function canUseBothWarehouses(User $user, StockTransfer $stockTransfer): bool
    {
        return $this->outletAccessService->canUseWarehouse($user, $stockTransfer->sourceWarehouse)
            && $this->outletAccessService->canUseWarehouse($user, $stockTransfer->destinationWarehouse);
    }
}
