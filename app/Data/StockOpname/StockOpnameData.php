<?php

namespace App\Data\StockOpname;

final readonly class StockOpnameData
{
    public function __construct(
        public ?string $notes,
        public ?int $warehouseId = null,
    ) {}

    public static function fromArray(array $validated): self
    {
        return new self(
            notes: $validated['notes'] ?? null,
            warehouseId: isset($validated['warehouse_id']) ? (int) $validated['warehouse_id'] : null,
        );
    }
}
