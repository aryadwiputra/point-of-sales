<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Pricing\DeletePricingRuleAction;
use App\Actions\Pricing\SavePricingRuleAction;
use App\Data\Pricing\SavePricingRuleData;
use App\Http\Controllers\Controller;
use App\Http\Requests\PricingRule\SavePricingRuleRequest;
use App\Models\Customer;
use App\Models\PricingRule;
use App\Queries\Pricing\PricingRuleQuery;
use App\Services\OutletAccessService;
use App\Services\PricingService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PricingRuleController extends Controller
{
    public function __construct(
        protected readonly PricingService $pricingService,
        protected readonly OutletAccessService $outletAccess,
        protected readonly PricingRuleQuery $pricingRuleQuery,
    ) {}

    public function index(Request $request, PricingRuleQuery $query)
    {
        $filters = [
            'search' => $request->input('search'),
            'status' => $request->input('status'),
            'target_type' => $request->input('target_type'),
            'kind' => $request->input('kind'),
        ];

        $outlet = $this->outletAccess->activeOutlet($request);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PricingRules/Index'), [
            'rules' => $query->forIndex($filters, $outlet, $this->perPage()),
            'filters' => $filters,
            'summary' => $query->summary($outlet),
            'recentAudits' => $query->recentAudits(),
        ]);
    }

    public function create(PricingRuleQuery $query)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PricingRules/Create'), $query->formOptions());
    }

    public function store(SavePricingRuleRequest $request, SavePricingRuleAction $action)
    {
        $validated = $this->pricingRuleQuery->normalize($request->validated());

        $action->execute(SavePricingRuleData::fromValidated(
            $validated,
            $this->outletAccess->activeOutlet($request)?->id,
            $request->user()?->id,
        ));

        return redirect()
            ->route('pricing-rules.index')
            ->with('success', 'Rule promo berhasil dibuat.');
    }

    public function edit(PricingRule $pricingRule, PricingRuleQuery $query)
    {
        abort_unless($this->pricingRuleQuery->canUse(request()->user(), $pricingRule), 404);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PricingRules/Edit'), [
            ...$query->formOptions(),
            'rule' => $query->detail($pricingRule),
        ]);
    }

    public function update(SavePricingRuleRequest $request, PricingRule $pricingRule, SavePricingRuleAction $action)
    {
        abort_unless($this->pricingRuleQuery->canUse(request()->user(), $pricingRule), 404);
        $validated = $this->pricingRuleQuery->normalize($request->validated());

        $action->execute(SavePricingRuleData::fromValidated($validated), $pricingRule);

        return redirect()
            ->route('pricing-rules.index')
            ->with('success', 'Rule promo berhasil diperbarui.');
    }

    public function destroy(PricingRule $pricingRule, DeletePricingRuleAction $action)
    {
        abort_unless($this->pricingRuleQuery->canUse(request()->user(), $pricingRule), 404);

        $action->execute($pricingRule);

        return back()->with('success', 'Rule promo berhasil dihapus.');
    }

    public function preview(SavePricingRuleRequest $request, PricingRuleQuery $query)
    {
        $validated = $this->pricingRuleQuery->normalize($request->validated());
        $rule = $this->pricingRuleQuery->buildPreview($validated);

        $sampleCarts = $query->previewCarts($rule);
        $customer = $request->filled('preview_customer_id')
            ? Customer::find($request->integer('preview_customer_id'))
            : null;

        return response()->json([
            'success' => true,
            'data' => $this->pricingService->previewCartWithRules($sampleCarts, $customer, collect([$rule]), $this->outletAccess->activeOutlet($request)),
        ]);
    }
}
