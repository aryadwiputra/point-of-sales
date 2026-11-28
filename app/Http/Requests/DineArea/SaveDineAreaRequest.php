<?php

namespace App\Http\Requests\DineArea;

use App\Models\DineArea;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SaveDineAreaRequest extends FormRequest
{
    public function authorize(): bool
    {
        $dineArea = $this->route('dineArea') ?? $this->route('dine_area');

        if (! $dineArea) {
            return true;
        }

        if (! $dineArea instanceof DineArea) {
            $dineArea = DineArea::query()->find($dineArea);
        }

        abort_if(! $dineArea, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $dineArea), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'sort_order' => ['integer', 'min:0'],
            'is_active' => ['boolean'],
        ];
    }
}
