<?php

namespace App\Http\Requests\DineOrder;

use Illuminate\Foundation\Http\FormRequest;

class StoreDineOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'items.*.unit_id' => ['nullable', 'exists:units,id'],
            'items.*.note' => ['nullable', 'string', 'max:255'],
            'items.*.modifier_ids' => ['nullable', 'array'],
            'items.*.modifier_ids.*' => ['integer'],
            'notes' => ['nullable', 'string', 'max:500'],
            'payment_option' => ['required', 'in:pay_at_counter,pay_online'],
        ];
    }
}
