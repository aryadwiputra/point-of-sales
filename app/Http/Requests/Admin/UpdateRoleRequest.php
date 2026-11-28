<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $role = $this->route('role');

        abort_if($role?->name === 'super-admin', 403, 'Role super-admin tidak dapat diubah.');
    }

    public function rules(): array
    {
        $role = $this->route('role');

        return [
            'name' => ['required', 'string', 'max:100', 'unique:roles,name,'.$role->id],
            'selectedPermission' => ['required', 'array'],
            'selectedPermission.*' => ['string', 'exists:permissions,name'],
        ];
    }
}
