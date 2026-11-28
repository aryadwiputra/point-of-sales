<?php

namespace App\Actions\Pricing;

use App\Actions\Pricing\Concerns\PricingRuleAuditPayload;
use App\Data\Pricing\SavePricingRuleData;
use App\Models\PricingRule;
use App\Services\AuditLogService;

class SavePricingRuleAction
{
    use PricingRuleAuditPayload;

    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(SavePricingRuleData $data, ?PricingRule $rule = null): PricingRule
    {
        if ($rule === null) {
            $rule = PricingRule::create([
                ...$data->attributes,
                'outlet_id' => $data->outletId,
                'created_by' => $data->actorId,
            ]);

            $this->syncRuleRelations($rule, $data->relations);

            $this->auditLogService->log(
                event: 'pricing_rule.created',
                module: 'pricing_rules',
                auditable: $rule,
                description: 'Rule promo/harga dibuat.',
                after: $this->auditPayload($rule->fresh(['qtyBreaks', 'bundleItems', 'buyGetItems']))
            );

            return $rule;
        }

        $before = $this->auditPayload($rule->load(['qtyBreaks', 'bundleItems', 'buyGetItems']));

        $rule->update($data->attributes);
        $this->syncRuleRelations($rule, $data->relations);

        $this->auditLogService->log(
            event: 'pricing_rule.updated',
            module: 'pricing_rules',
            auditable: $rule,
            description: 'Rule promo/harga diperbarui.',
            before: $before,
            after: $this->auditPayload($rule->fresh(['qtyBreaks', 'bundleItems', 'buyGetItems']))
        );

        return $rule;
    }

    protected function syncRuleRelations(PricingRule $rule, array $relations): void
    {
        $rule->qtyBreaks()->delete();
        foreach ($relations['qty_breaks'] as $payload) {
            $rule->qtyBreaks()->create($payload);
        }

        $rule->bundleItems()->delete();
        foreach ($relations['bundle_items'] as $payload) {
            $rule->bundleItems()->create($payload);
        }

        $rule->buyGetItems()->delete();
        foreach ($relations['buy_get_items'] as $payload) {
            $rule->buyGetItems()->create($payload);
        }
    }
}
