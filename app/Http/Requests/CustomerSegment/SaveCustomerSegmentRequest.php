<?php

namespace App\Http\Requests\CustomerSegment;

use App\Models\CustomerSegment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SaveCustomerSegmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in([CustomerSegment::TYPE_MANUAL, CustomerSegment::TYPE_AUTO])],
            'is_active' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string', 'max:1000'],
            'auto_rule_type' => ['nullable', Rule::in([
                CustomerSegment::RULE_SPENDING,
                CustomerSegment::RULE_PURCHASE_FREQUENCY,
                CustomerSegment::RULE_RECEIVABLE_BEHAVIOR,
            ])],
            'rule_config' => ['nullable', 'array'],
            'rule_config.min_total_spent' => ['nullable', 'integer', 'min:0'],
            'rule_config.min_transaction_count' => ['nullable', 'integer', 'min:0'],
            'rule_config.recent_days' => ['nullable', 'integer', 'min:1'],
            'rule_config.inactivity_days_min' => ['nullable', 'integer', 'min:1'],
            'rule_config.require_outstanding_receivable' => ['nullable', 'boolean'],
            'rule_config.overdue_only' => ['nullable', 'boolean'],
        ];
    }

    public function validated($key = null, $default = null)
    {
        $validated = parent::validated($key, $default);

        if ($key !== null) {
            return $validated;
        }

        $segment = $this->route('customerSegment') ?? $this->route('customer_segment');

        $validated['slug'] = $segment?->slug ?? Str::slug($validated['name']);
        if (! $segment && CustomerSegment::query()->where('slug', $validated['slug'])->exists()) {
            $validated['slug'] .= '-'.Str::lower(Str::random(4));
        }

        if ($validated['type'] === CustomerSegment::TYPE_MANUAL) {
            $validated['auto_rule_type'] = null;
            $validated['rule_config'] = null;
        } else {
            $validated['rule_config'] = $validated['rule_config'] ?? [];
        }

        $validated['is_active'] = (bool) ($validated['is_active'] ?? false);

        return $validated;
    }
}
