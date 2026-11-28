<?php

namespace App\Data\SalesReturn;

final readonly class CreateSalesReturnData
{
    /**
     * @param  CreateSalesReturnItemData[]  $items
     */
    public function __construct(
        public string $returnType,
        public ?string $notes,
        public array $items,
    ) {}

    public static function fromArray(array $validated): self
    {
        return new self(
            returnType: $validated['return_type'],
            notes: $validated['notes'] ?? null,
            items: array_map(
                fn (array $item) => CreateSalesReturnItemData::fromArray($item),
                $validated['items'],
            ),
        );
    }
}
