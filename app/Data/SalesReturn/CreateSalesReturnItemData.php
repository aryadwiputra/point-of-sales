<?php

namespace App\Data\SalesReturn;

final readonly class CreateSalesReturnItemData
{
    public function __construct(
        public int $transactionDetailId,
        public int $qtyReturn,
        public ?string $returnReason,
        public bool $restockToInventory = true,
        public ?int $exchangeProductId = null,
        public int $exchangeQty = 0,
        public ?int $exchangeUnitPrice = null,
    ) {}

    public static function fromArray(array $item): self
    {
        return new self(
            transactionDetailId: (int) $item['transaction_detail_id'],
            qtyReturn: (int) ($item['qty_return'] ?? 0),
            returnReason: $item['return_reason'] ?? null,
            restockToInventory: (bool) ($item['restock_to_inventory'] ?? true),
            exchangeProductId: isset($item['exchange_product_id']) ? (int) $item['exchange_product_id'] : null,
            exchangeQty: (int) ($item['exchange_qty'] ?? 0),
            exchangeUnitPrice: isset($item['exchange_unit_price']) ? (int) $item['exchange_unit_price'] : null,
        );
    }
}
