<?php

namespace App\Http\Requests\DineTable;

use App\Models\DiningTable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SaveDineTableRequest extends FormRequest
{
    public function authorize(): bool
    {
        $dineTable = $this->route('dineTable') ?? $this->route('dine_table');

        if (! $dineTable) {
            return true;
        }

        if (! $dineTable instanceof DiningTable) {
            $dineTable = DiningTable::query()->find($dineTable);
        }

        abort_if(! $dineTable, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $dineTable), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'dine_area_id' => ['nullable', 'exists:dine_areas,id'],
            'name' => ['required', 'string', 'max:100'],
            'capacity' => ['integer', 'min:0'],
            'pos_x' => ['integer', 'min:0', 'max:24'],
            'pos_y' => ['integer', 'min:0', 'max:14'],
            'shape' => [Rule::in(['circle', 'square'])],
            'sort_order' => ['integer', 'min:0'],
            'is_active' => ['boolean'],
        ];
    }
}
