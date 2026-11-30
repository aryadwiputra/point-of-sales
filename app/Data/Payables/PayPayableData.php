<?php

namespace App\Data\Payables;

/**
 * Validated payload for recording a supplier payable payment.
 */
final readonly class PayPayableData
{
    public function __construct(
        public float $amount,
        public string $paidAt,
        public string $method,
        public ?int $bankAccountId = null,
        public ?string $note = null,
    ) {}

    public static function fromArray(array $validated): self
    {
        return new self(
            amount: (float) $validated['amount'],
            paidAt: $validated['paid_at'],
            method: $validated['method'],
            bankAccountId: ! empty($validated['bank_account_id']) ? (int) $validated['bank_account_id'] : null,
            note: $validated['note'] ?? null,
        );
    }
}
