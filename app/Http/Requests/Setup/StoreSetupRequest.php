<?php

namespace App\Http\Requests\Setup;

use App\Http\Controllers\Setup\SetupController;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StoreSetupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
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
            'branch_mode' => 'required|string|in:single,multi',
        ];

        if ($this->input('branch_mode') === 'multi') {
            $notPusat = static function (string $attribute, mixed $value, Closure $fail): void {
                if (is_string($value) && strtoupper($value) === 'PUSAT') {
                    $fail('The PUSAT code is reserved for the central outlet/warehouse.');
                }
            };

            $rules['branches'] = 'required|array|min:1|max:10';
            $rules['branches.*.outlet_code'] = [
                'required',
                'string',
                'max:20',
                'distinct',
                'unique:outlets,code',
                $notPusat,
            ];
            $rules['branches.*.outlet_name'] = 'required|string|max:100';
            $rules['branches.*.warehouse_code'] = [
                'required',
                'string',
                'max:20',
                'distinct',
                'unique:warehouses,code',
                $notPusat,
            ];
            $rules['branches.*.warehouse_name'] = 'required|string|max:100';
            $rules['branches.*.address'] = 'nullable|string|max:500';
            $rules['branches.*.phone'] = 'nullable|string|max:50';
            $rules['branches.*.sales_enabled'] = 'nullable|boolean';
        }

        return $rules;
    }
}
