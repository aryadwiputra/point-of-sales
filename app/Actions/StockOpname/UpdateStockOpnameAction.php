<?php

namespace App\Actions\StockOpname;

use App\Data\StockOpname\StockOpnameData;
use App\Models\StockOpname;
use App\Services\StockOpnameService;

class UpdateStockOpnameAction
{
    public function __construct(
        private readonly StockOpnameService $stockOpnameService,
    ) {}

    public function execute(StockOpname $stockOpname, StockOpnameData $data): StockOpname
    {
        $this->stockOpnameService->ensureDraft($stockOpname);

        $stockOpname->update([
            'notes' => $data->notes,
        ]);

        return $stockOpname;
    }
}
