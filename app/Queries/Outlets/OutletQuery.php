<?php

namespace App\Queries\Outlets;

use App\Models\Outlet;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;

class OutletQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function accessibleOutlets(User $user): Collection
    {
        return $this->outletAccessService->accessibleOutlets($user)
            ->load(['warehouses' => fn ($query) => $query->orderBy('sort_order')->orderBy('code')]);
    }

    public function ensureAccess(User $user, Outlet $outlet): void
    {
        abort_unless(Gate::forUser($user)->allows('view', $outlet), 404);
    }

    public function hasOperationalHistory(Outlet $outlet): bool
    {
        $warehouseIds = $outlet->warehouses()->pluck('id');
        if ($warehouseIds->isEmpty()) {
            return false;
        }

        foreach ([
            'transactions', 'carts', 'stock_mutations', 'cashier_shifts', 'purchase_orders',
            'goods_receivings', 'supplier_returns', 'stock_opnames', 'product_batches',
        ] as $table) {
            if (Schema::hasTable($table) && Schema::hasColumn($table, 'warehouse_id')
                && DB::table($table)->whereIn('warehouse_id', $warehouseIds)->exists()) {
                return true;
            }
        }

        return Schema::hasTable('stock_transfers') && (
            DB::table('stock_transfers')->whereIn('source_warehouse_id', $warehouseIds)->exists()
            || DB::table('stock_transfers')->whereIn('destination_warehouse_id', $warehouseIds)->exists()
        );
    }

    public function hasOpenShift(Outlet $outlet): bool
    {
        return DB::table('cashier_shifts')
            ->whereIn('warehouse_id', $outlet->warehouses()->pluck('id'))
            ->where('status', 'open')
            ->exists();
    }
}
