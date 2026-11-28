<?php

namespace App\Http\Requests\Region;

use Illuminate\Foundation\Http\FormRequest;

class VillagesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'district_id' => 'required|string',
        ];
    }
}
