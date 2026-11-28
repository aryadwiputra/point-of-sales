<?php

namespace App\Http\Requests\Payable;

use App\Models\Payable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class PayPayableRequest extends FormRequest
{
    public function authorize(): bool
    {
        $payable = $this->route('payable');

        if (! $payable) {
            return true;
        }

        if (! $payable instanceof Payable) {
            $payable = Payable::query()->find($payable);
        }

        abort_if(! $payable, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $payable), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:1'],
            'paid_at' => ['required', 'date'],
            'method' => ['required', 'string', 'max:30'],
            'bank_account_id' => ['nullable', 'exists:bank_accounts,id'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
