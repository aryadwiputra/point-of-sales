<?php

namespace App\Http\Requests\Payable;

use Illuminate\Foundation\Http\FormRequest;

class SupplierStatementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'supplier_id' => ['required', 'exists:suppliers,id'],
        ];
    }
}
