<?php

namespace App\Http\Requests\Pos;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => [
                'nullable',
                'integer',
                'exists:customers,id',
                'required_if:payment_method,pay_later',
            ],
            'customer_voucher_id' => ['nullable', 'integer', 'exists:customer_vouchers,id'],
            'discount' => ['nullable', 'integer', 'min:0'],
            'shipping_cost' => ['nullable', 'integer', 'min:0'],
            'courier' => ['nullable', 'string', 'max:100'],
            'redeem_points' => ['nullable', 'integer', 'min:0'],
            'cash' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'in:cash,bank_transfer,midtrans,xendit,qris,pay_later,split'],
            'bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'due_date' => ['nullable', 'date', 'required_if:payment_method,pay_later'],
            'customer_npwp' => ['nullable', 'string', 'max:50'],
            'order_type' => ['nullable', 'in:in_store,takeaway,delivery'],
            'note' => ['nullable', 'string', 'max:1000'],
            'tenders' => ['nullable', 'array', 'max:2'],
            'tenders.*.method' => ['required', 'string'],
            'tenders.*.amount' => ['required', 'integer', 'min:1'],
            'tenders.*.cash_received' => ['nullable', 'integer', 'min:0'],
            'tenders.*.bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'client_uuid' => ['nullable', 'uuid'],
            'sync_fingerprint' => ['nullable', 'string', 'max:64'],
            'source' => ['nullable', 'in:pos,dine_in,api'],
        ];
    }
}
