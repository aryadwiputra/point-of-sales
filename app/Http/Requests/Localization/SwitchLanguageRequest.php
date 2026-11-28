<?php

namespace App\Http\Requests\Localization;

use Illuminate\Foundation\Http\FormRequest;

class SwitchLanguageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'locale' => ['required', 'string', 'in:id,en'],
        ];
    }
}
