<?php

namespace App\Http\Requests\Warehouse;

use App\Models\Warehouse;
use App\Services\OutletAccessService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateWarehouseRequest extends FormRequest
{
    public function authorize(): bool
    {
        $warehouse = $this->route('warehouse');

        if (! $warehouse) {
            return true;
        }

        if (! $warehouse instanceof Warehouse) {
            $warehouse = Warehouse::query()->find($warehouse);
        }

        abort_if(! $warehouse, 404);
        abort_unless(app(OutletAccessService::class)->canUseWarehouse($this->user(), $warehouse), 404);

        return true;
    }

    public function rules(): array
    {
        $warehouse = $this->route('warehouse');

        return [
            'code' => ['required', 'string', 'max:20', Rule::unique('warehouses', 'code')->ignore($warehouse->id)],
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', Rule::in(['main', 'branch', 'warehouse'])],
            'address' => ['nullable', 'string', 'max:500'],
            'phone' => ['nullable', 'string', 'max:20'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ];
    }
}
