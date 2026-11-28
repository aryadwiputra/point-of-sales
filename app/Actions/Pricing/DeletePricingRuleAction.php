<?php

namespace App\Actions\Pricing;

use App\Actions\Pricing\Concerns\PricingRuleAuditPayload;
use App\Models\PricingRule;
use App\Services\AuditLogService;

class DeletePricingRuleAction
{
    use PricingRuleAuditPayload;

    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(PricingRule $rule): void
    {
        $before = $this->auditPayload($rule->load(['qtyBreaks', 'bundleItems', 'buyGetItems']));
        $rule->delete();

        $this->auditLogService->log(
            event: 'pricing_rule.deleted',
            module: 'pricing_rules',
            auditable: $rule,
            description: 'Rule promo/harga dihapus.',
            before: $before
        );
    }
}
