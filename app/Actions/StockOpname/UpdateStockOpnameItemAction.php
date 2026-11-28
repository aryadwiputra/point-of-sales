<?php

namespace App\Actions\StockOpname;

use App\Data\StockOpname\StockOpnameItemData;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Services\StockOpnameService;
use Illuminate\Validation\ValidationException;

class UpdateStockOpnameItemAction
{
    public function __construct(
        private readonly StockOpnameService $stockOpnameService,
    ) {}

    public function execute(StockOpname $stockOpname, StockOpnameItem|int $item, StockOpnameItemData $data): StockOpnameItem
    {
        $this->stockOpnameService->ensureDraft($stockOpname);

        if (! $item instanceof StockOpnameItem) {
            $item = StockOpnameItem::findOrFail($item);
        }

        $this->stockOpnameService->ensureItemBelongsToOpname($stockOpname, $item);

        $physicalStock = $data->physicalStock;
        $difference = $physicalStock !== null
            ? $physicalStock - $item->system_stock
            : null;

        $adjustmentReason = $data->adjustmentReason;

        if ($difference !== null && $difference !== 0 && blank($adjustmentReason)) {
            throw ValidationException::withMessages([
                'adjustment_reason' => 'Alasan adjustment wajib diisi jika ada selisih stok.',
            ]);
        }

        if ($difference === 0) {
            $adjustmentReason = null;
        }

        $item->update([
            'physical_stock' => $physicalStock,
            'difference' => $difference,
            'adjustment_reason' => $adjustmentReason,
        ]);

        return $item;
    }
}
