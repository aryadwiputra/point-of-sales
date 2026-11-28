<?php

namespace App\Http\Requests\Region;

use Illuminate\Foundation\Http\FormRequest;

class DistrictsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'regency_id' => 'required|string',
        ];
    }
}
