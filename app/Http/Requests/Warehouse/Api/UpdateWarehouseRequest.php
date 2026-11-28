<?php

namespace App\Http\Requests\Warehouse\Api;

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
            'code' => ['sometimes', 'string', 'max:50', Rule::unique('warehouses', 'code')->ignore($warehouse->id)],
            'name' => ['sometimes', 'string', 'max:255'],
            'type' => ['nullable', Rule::in(['main', 'branch', 'warehouse'])],
            'address' => ['nullable', 'string'],
            'phone' => ['nullable', 'string', 'max:30'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
