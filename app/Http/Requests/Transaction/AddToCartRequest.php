<?php

namespace App\Http\Requests\Transaction;

use Illuminate\Foundation\Http\FormRequest;

class AddToCartRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'unit_id' => ['nullable', 'integer'],
            'modifier_ids' => ['nullable', 'array'],
            'modifier_ids.*' => ['integer'],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
