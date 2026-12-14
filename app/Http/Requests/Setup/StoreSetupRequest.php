<?php

namespace App\Http\Requests\Setup;

use App\Http\Controllers\Setup\SetupController;
use App\Models\Warehouse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;

class StoreSetupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'store_name' => 'required|string|max:255',
            'store_address' => 'nullable|string|max:500',
            'store_phone' => 'nullable|string|max:50',
            'store_email' => 'nullable|email|max:255',
            'store_logo' => 'nullable|image|max:2048',
            'business_type' => 'required|string|in:'.implode(',', array_keys(SetupController::BUSINESS_TYPES)),
            'categories' => 'required|array|min:1',
            'categories.*' => 'required|string|max:255',
            'user_name' => 'required|string|max:255',
            'user_email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8',
            'warehouse_id' => [
                'nullable',
                'integer',
                'exists:warehouses,id',
                function ($attribute, $value, $fail) {
                    if ($value && ! Warehouse::whereKey($value)->where('code', 'PUSAT')->exists()) {
                        $fail('Wizard setup hanya dapat memakai gudang PUSAT.');
                    }
                },
            ],
            'warehouse_code' => [
                'required',
                'string',
                'max:20',
                function ($attribute, $value, $fail) {
                    $warehouseId = $this->input('warehouse_id');
                    $exists = DB::table('warehouses')
                        ->where('code', $value)
                        ->when($warehouseId, fn ($q) => $q->where('id', '!=', $warehouseId))
                        ->exists();
                    if ($exists) {
                        $fail('Kode gudang sudah digunakan.');
                    }
                },
            ],
            'warehouse_name' => 'required|string|max:255',
            'branches' => 'required|array|min:1|max:10',
            'branches.*.outlet_code' => [
                'required',
                'string',
                'max:20',
                'distinct',
                'unique:outlets,code',
            ],
            'branches.*.outlet_name' => 'required|string|max:100',
            'branches.*.warehouse_code' => [
                'required',
                'string',
                'max:20',
                'distinct',
                'unique:warehouses,code',
            ],
            'branches.*.warehouse_name' => 'required|string|max:100',
            'branches.*.address' => 'nullable|string|max:500',
            'branches.*.phone' => 'nullable|string|max:50',
            'branches.*.sales_enabled' => 'nullable|boolean',
        ];
    }
}
