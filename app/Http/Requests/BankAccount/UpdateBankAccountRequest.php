<?php

namespace App\Http\Requests\BankAccount;

use App\Models\BankAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateBankAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        $bankAccount = $this->route('bankAccount') ?? $this->route('bank_account');

        if (! $bankAccount) {
            return true;
        }

        if (! $bankAccount instanceof BankAccount) {
            $bankAccount = BankAccount::query()->find($bankAccount);
        }

        abort_if(! $bankAccount, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $bankAccount), 404);

        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->hasFile('logo')) {
            $this->request->remove('logo');
        }
    }

    public function rules(): array
    {
        return [
            'bank_name' => ['required', 'string', 'max:100'],
            'account_number' => ['required', 'string', 'max:50'],
            'account_name' => ['required', 'string', 'max:100'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,svg', 'max:1024'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
