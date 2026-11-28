<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Pricing\DeletePricingRuleAction;
use App\Actions\Pricing\SavePricingRuleAction;
use App\Data\Pricing\SavePricingRuleData;
use App\Http\Controllers\Controller;
use App\Http\Requests\PricingRule\SavePricingRuleRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Customer;
use App\Models\PricingRule;
use App\Queries\Pricing\PricingRuleQuery;
use App\Services\OutletAccessService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PricingRuleController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly PricingService $pricingService,
        private readonly OutletAccessService $outletAccess,
    ) {}

    public function listRules(Request $request, PricingRuleQuery $query): JsonResponse
    {
        $filters = [
            'search' => $request->input('search'),
            'status' => $request->input('status'),
            'target_type' => $request->input('target_type'),
            'kind' => $request->input('kind'),
        ];

        $outlet = $this->outletAccess->activeOutlet($request);

        return $this->paginated(
            $query->forIndex($filters, $outlet, $this->perPage()),
            [
                'filters' => $filters,
                'summary' => $query->summary($outlet),
                'recent_audits' => $query->recentAudits(),
            ]
        );
    }

    public function createData(PricingRuleQuery $query): JsonResponse
    {
        return $this->ok($query->formOptions());
    }

    public function storeRule(SavePricingRuleRequest $request, SavePricingRuleAction $action, PricingRuleQuery $query): JsonResponse
    {
        $validated = $query->normalize($request->validated());

        $rule = $action->execute(SavePricingRuleData::fromValidated(
            $validated,
            $this->outletAccess->activeOutlet($request)?->id,
            $request->user()?->id,
        ));

        return $this->created($query->detail($rule));
    }

    public function showRule(PricingRule $pricingRule, PricingRuleQuery $query): JsonResponse
    {
        abort_unless($query->canUse(request()->user(), $pricingRule), 404);

        return $this->ok([
            'rule' => $query->detail($pricingRule),
            ...$query->formOptions(),
        ]);
    }

    public function updateRule(SavePricingRuleRequest $request, PricingRule $pricingRule, SavePricingRuleAction $action, PricingRuleQuery $query): JsonResponse
    {
        abort_unless($query->canUse(request()->user(), $pricingRule), 404);
        $validated = $query->normalize($request->validated());

        $action->execute(SavePricingRuleData::fromValidated($validated), $pricingRule);

        return $this->ok(['rule' => $query->detail($pricingRule->fresh())]);
    }

    public function destroyRule(PricingRule $pricingRule, DeletePricingRuleAction $action, PricingRuleQuery $query): JsonResponse
    {
        abort_unless($query->canUse(request()->user(), $pricingRule), 404);

        $action->execute($pricingRule);

        return $this->noContent();
    }

    public function previewRule(SavePricingRuleRequest $request, PricingRuleQuery $query): JsonResponse
    {
        $validated = $query->normalize($request->validated());
        $rule = $query->buildPreview($validated);

        $sampleCarts = $query->previewCarts($rule);
        $customer = $request->filled('preview_customer_id')
            ? Customer::find($request->integer('preview_customer_id'))
            : null;

        return $this->ok($this->pricingService->previewCartWithRules(
            $sampleCarts,
            $customer,
            collect([$rule]),
            $this->outletAccess->activeOutlet($request)
        ));
    }
}
