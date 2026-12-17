<?php

namespace App\Http\Requests\Appearance;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAppearanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user();
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'theme' => ['required', 'string', Rule::in(config('appearance.themes'))],
            'mode' => ['required', 'string', Rule::in(config('appearance.modes'))],
            'color' => ['required', 'string', Rule::in(config('appearance.colors'))],
            'font' => ['required', 'string', Rule::in(config('appearance.fonts'))],
            'density' => ['required', 'string', Rule::in(config('appearance.densities'))],
        ];
    }
}
