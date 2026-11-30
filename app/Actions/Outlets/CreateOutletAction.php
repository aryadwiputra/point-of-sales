<?php

namespace App\Actions\Outlets;

use App\Data\Outlets\CreateOutletData;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Creates a new outlet, initializes its default warehouse, and links existing products.
 */
class CreateOutletAction
{
    public function execute(CreateOutletData $data, User $actor): Outlet
    {
        return DB::transaction(function () use ($data, $actor): Outlet {
            $outlet = Outlet::create([
                'code' => $data->code,
                'name' => $data->name,
                'is_active' => true,
                'is_sales_enabled' => $data->isSalesEnabled,
                'address' => $data->address,
                'phone' => $data->phone,
                'email' => $data->email,
            ]);

            $warehouse = $outlet->warehouses()->create([
                'code' => $data->warehouseCode,
                'name' => $data->warehouseName,
                'type' => $outlet->is_sales_enabled ? 'branch' : 'warehouse',
                'address' => $outlet->address,
                'phone' => $outlet->phone,
                'is_active' => true,
                'sort_order' => 0,
            ]);

            $warehouse->products()->syncWithPivotValues(Product::pluck('id'), ['stock' => 0]);

            if (! $actor->isSuperAdmin()) {
                $actor->outlets()->syncWithoutDetaching([
                    $outlet->id => ['is_default' => true],
                ]);
            }

            return $outlet;
        });
    }
}
