<?php

namespace App\Data\Outlets;

/**
 * Validated payload for creating an outlet and its primary warehouse.
 */
final readonly class CreateOutletData
{
    public function __construct(
        public string $code,
        public string $name,
        public string $warehouseCode,
        public string $warehouseName,
        public bool $isSalesEnabled = true,
        public ?string $address = null,
        public ?string $phone = null,
        public ?string $email = null,
    ) {}

    public static function fromArray(array $validated): self
    {
        return new self(
            code: strtoupper($validated['code']),
            name: $validated['name'],
            warehouseCode: strtoupper($validated['warehouse_code']),
            warehouseName: $validated['warehouse_name'],
            isSalesEnabled: (bool) ($validated['is_sales_enabled'] ?? true),
            address: $validated['address'] ?? null,
            phone: $validated['phone'] ?? null,
            email: $validated['email'] ?? null,
        );
    }
}
