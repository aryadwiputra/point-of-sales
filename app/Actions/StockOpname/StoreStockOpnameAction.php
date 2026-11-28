<?php

namespace App\Actions\StockOpname;

use App\Data\StockOpname\StockOpnameData;
use App\Models\StockOpname;
use App\Models\User;
use App\Services\StockOpnameService;

class StoreStockOpnameAction
{
    public function __construct(
        private readonly StockOpnameService $stockOpnameService,
    ) {}

    public function execute(StockOpnameData $data, ?User $actor): StockOpname
    {
        return StockOpname::create([
            'code' => $this->stockOpnameService->generateCode(),
            'warehouse_id' => $data->warehouseId,
            'notes' => $data->notes,
            'status' => 'draft',
            'created_by' => $actor?->id,
        ]);
    }
}
