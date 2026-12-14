<?php

namespace App\Http\Requests\Modifier;

use Illuminate\Foundation\Http\FormRequest;

class ModifierOptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'modifier_group_id' => ['required', 'exists:modifier_groups,id'],
            'name' => ['required', 'string', 'max:255'],
            'price_delta' => ['required', 'integer', 'min:-1000000', 'max:1000000'],
            'cost' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'is_default' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
