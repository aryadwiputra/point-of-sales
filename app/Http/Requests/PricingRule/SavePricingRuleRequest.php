<?php

namespace App\Http\Requests\PricingRule;

use App\Models\PricingRule;
use App\Models\PricingRuleBuyGetItem;
use App\Services\LoyaltyService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator as ValidatorFacade;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SavePricingRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        $pricingRule = $this->route('pricingRule') ?? $this->route('pricing_rule');

        if (! $pricingRule) {
            return true;
        }

        if (! $pricingRule instanceof PricingRule) {
            $pricingRule = PricingRule::query()->find($pricingRule);
        }

        abort_if(! $pricingRule, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $pricingRule), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'kind' => ['required', Rule::in([
                PricingRule::KIND_STANDARD_DISCOUNT,
                PricingRule::KIND_QTY_BREAK,
                PricingRule::KIND_BUNDLE_PRICE,
                PricingRule::KIND_BUY_X_GET_Y,
            ])],
            'is_active' => ['nullable', 'boolean'],
            'priority' => ['required', 'integer', 'min:0'],
            'target_type' => ['required', Rule::in([
                PricingRule::TARGET_ALL,
                PricingRule::TARGET_PRODUCT,
                PricingRule::TARGET_CATEGORY,
            ])],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'customer_scope' => ['required', Rule::in([
                PricingRule::SCOPE_ALL,
                PricingRule::SCOPE_WALK_IN,
                PricingRule::SCOPE_REGISTERED,
                PricingRule::SCOPE_MEMBER,
            ])],
            'eligible_loyalty_tiers' => ['nullable', 'array'],
            'eligible_loyalty_tiers.*' => ['string', Rule::in(array_keys(app(LoyaltyService::class)->tiers()))],
            'discount_type' => ['required', Rule::in([
                PricingRule::TYPE_PERCENTAGE,
                PricingRule::TYPE_FIXED_AMOUNT,
                PricingRule::TYPE_FIXED_PRICE,
            ])],
            'discount_value' => ['required', 'numeric', 'min:0.01'],
            'preview_quantity_multiplier' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'qty_breaks' => ['nullable', 'array'],
            'qty_breaks.*.min_qty' => ['required_with:qty_breaks', 'integer', 'min:1'],
            'qty_breaks.*.discount_type' => ['required_with:qty_breaks', Rule::in([
                PricingRule::TYPE_PERCENTAGE,
                PricingRule::TYPE_FIXED_AMOUNT,
                PricingRule::TYPE_FIXED_PRICE,
            ])],
            'qty_breaks.*.discount_value' => ['required_with:qty_breaks', 'numeric', 'min:0.01'],
            'qty_breaks.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'bundle_items' => ['nullable', 'array'],
            'bundle_items.*.product_id' => ['required_with:bundle_items', 'integer', 'exists:products,id'],
            'bundle_items.*.quantity' => ['required_with:bundle_items', 'integer', 'min:1'],
            'bundle_items.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'buy_get_items' => ['nullable', 'array'],
            'buy_get_items.*.product_id' => ['required_with:buy_get_items', 'integer', 'exists:products,id'],
            'buy_get_items.*.role' => ['required_with:buy_get_items', Rule::in([
                PricingRuleBuyGetItem::ROLE_BUY,
                PricingRuleBuyGetItem::ROLE_GET,
            ])],
            'buy_get_items.*.quantity' => ['required_with:buy_get_items', 'integer', 'min:1'],
            'buy_get_items.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $validated = $validator->validated();

            if ($validated['target_type'] === PricingRule::TARGET_PRODUCT && empty($validated['product_id'])) {
                ValidatorFacade::make($this->all(), ['product_id' => ['required']])->validate();
            }

            if ($validated['target_type'] === PricingRule::TARGET_CATEGORY && empty($validated['category_id'])) {
                ValidatorFacade::make($this->all(), ['category_id' => ['required']])->validate();
            }

            if ($validated['kind'] === PricingRule::KIND_QTY_BREAK && empty($validated['qty_breaks'])) {
                ValidatorFacade::make($this->all(), ['qty_breaks' => ['required', 'array', 'min:1']])->validate();
            }

            if ($validated['kind'] === PricingRule::KIND_BUNDLE_PRICE && count($validated['bundle_items'] ?? []) < 2) {
                ValidatorFacade::make($this->all(), ['bundle_items' => ['required', 'array', 'min:2']])->validate();
            }

            if ($validated['kind'] === PricingRule::KIND_BUY_X_GET_Y) {
                $buyCount = collect($validated['buy_get_items'] ?? [])->where('role', PricingRuleBuyGetItem::ROLE_BUY)->count();
                $getCount = collect($validated['buy_get_items'] ?? [])->where('role', PricingRuleBuyGetItem::ROLE_GET)->count();

                if ($buyCount === 0 || $getCount === 0) {
                    ValidatorFacade::make($this->all(), ['buy_get_items' => ['required', 'array', 'min:2']])->validate();
                }
            }

            if (
                $validated['discount_type'] === PricingRule::TYPE_PERCENTAGE
                && (float) $validated['discount_value'] > 100
            ) {
                ValidatorFacade::make($this->all(), ['discount_value' => ['max:100']])->validate();
            }
        });
    }
}
