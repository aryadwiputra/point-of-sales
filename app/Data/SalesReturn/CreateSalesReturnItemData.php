<?php

namespace App\Data\SalesReturn;

final readonly class CreateSalesReturnItemData
{
    public function __construct(
        public int $transactionDetailId,
        public int $qtyReturn,
        public ?string $returnReason,
        public bool $restockToInventory = true,
    ) {}

    public static function fromArray(array $item): self
    {
        return new self(
            transactionDetailId: (int) $item['transaction_detail_id'],
            qtyReturn: (int) ($item['qty_return'] ?? 0),
            returnReason: $item['return_reason'] ?? null,
            restockToInventory: (bool) ($item['restock_to_inventory'] ?? true),
        );
    }
}
