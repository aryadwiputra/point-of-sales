<?php

namespace App\Data\Pricing;

final readonly class SavePricingRuleData
{
    public function __construct(
        public array $attributes,
        public array $relations,
        public ?int $outletId = null,
        public ?int $actorId = null,
    ) {}

    public static function fromValidated(array $validated, ?int $outletId = null, ?int $actorId = null): self
    {
        return new self(
            attributes: $validated['rule'],
            relations: $validated['relations'],
            outletId: $outletId,
            actorId: $actorId,
        );
    }
}
