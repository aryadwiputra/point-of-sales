<?php

namespace App\Data\Receivables;

/**
 * Validated payload for recording a customer receivable payment.
 */
final readonly class PayReceivableData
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
