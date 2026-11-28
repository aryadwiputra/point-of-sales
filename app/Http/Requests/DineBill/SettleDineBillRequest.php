<?php

namespace App\Http\Requests\DineBill;

use App\Models\DineBill;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class SettleDineBillRequest extends FormRequest
{
    public function authorize(): bool
    {
        $dineBill = $this->route('dineBill') ?? $this->route('dine_bill');

        if (! $dineBill) {
            return true;
        }

        if (! $dineBill instanceof DineBill) {
            $dineBill = DineBill::query()->find($dineBill);
        }

        abort_if(! $dineBill, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $dineBill), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_voucher_id' => ['nullable', 'integer', 'exists:customer_vouchers,id'],
            'discount' => ['nullable', 'integer', 'min:0'],
            'redeem_points' => ['nullable', 'integer', 'min:0'],
            'pay_later' => ['boolean'],
            'due_date' => ['nullable', 'date'],
            'cash' => ['nullable', 'integer', 'min:0'],
            'payment_gateway' => ['nullable', 'string', 'max:30'],
            'bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'tenders' => ['nullable', 'array', 'max:2'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
