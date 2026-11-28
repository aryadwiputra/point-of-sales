<?php

namespace App\Models\Concerns;

trait HasWarehouseScope
{
    public function scopeForWarehouse($query, $warehouseId = null)
    {
        if ($warehouseId !== null && $warehouseId !== '') {
            $query->where('warehouse_id', $warehouseId);
        }

        return $query;
    }
}
