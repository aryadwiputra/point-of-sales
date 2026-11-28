<?php

namespace App\Queries\StockOpnames;

use App\Models\StockOpname;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\OutletAccessService;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class StockOpnameQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');

        return StockOpname::query()
            ->whereIn('warehouse_id', $warehouseIds)
            ->with(['creator:id,name', 'finalizer:id,name', 'warehouse:id,code,name'])
            ->when($filters['search'], function ($query, $search) {
                $query->where(function ($builder) use ($search) {
                    $builder
                        ->where('code', 'like', '%'.$search.'%')
                        ->orWhere('notes', 'like', '%'.$search.'%');
                });
            })
            ->when($filters['status'], fn ($query, $status) => $query->where('status', $status))
            ->when($filters['date_from'], fn ($query, $date) => $query->whereDate('created_at', '>=', $date))
            ->when($filters['date_to'], fn ($query, $date) => $query->whereDate('created_at', '<=', $date))
            ->when($filters['warehouse_id'], fn ($query, $warehouseId) => $query->where('warehouse_id', $warehouseId))
            ->withCount('items')
            ->latest()
            ->paginate($perPage)->withQueryString();
    }

    public function createData(User $user): array
    {
        return [
            'warehouses' => $this->outletAccessService->warehousesFor($user),
        ];
    }

    public function detail(StockOpname $stockOpname): StockOpname
    {
        $stockOpname->load([
            'creator:id,name',
            'finalizer:id,name',
            'items.product.category:id,name',
        ]);

        return $stockOpname;
    }

    public function ensureWarehouseAccess($user, ?int $warehouseId, string $ability = 'view'): void
    {
        $warehouse = $warehouseId ? Warehouse::findOrFail($warehouseId) : null;
        $stockOpname = new StockOpname(['warehouse_id' => $warehouseId]);
        $stockOpname->setRelation('warehouse', $warehouse);

        abort_unless(Gate::forUser($user)->allows($ability, $stockOpname), 403);
    }
}
