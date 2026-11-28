<?php

namespace App\Data\StockOpname;

final readonly class StockOpnameItemData
{
    public function __construct(
        public ?int $physicalStock,
        public ?string $adjustmentReason,
    ) {}

    public static function fromArray(array $validated): self
    {
        $physicalStock = $validated['physical_stock'] ?? null;

        return new self(
            physicalStock: $physicalStock === null ? null : (int) $physicalStock,
            adjustmentReason: $validated['adjustment_reason'] ?? null,
        );
    }
}
