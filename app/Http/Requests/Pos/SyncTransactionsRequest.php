<?php

namespace App\Http\Requests\Pos;

use Illuminate\Foundation\Http\FormRequest;

class SyncTransactionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'transactions' => ['required', 'array', 'max:50'],
            'transactions.*.client_uuid' => ['required', 'uuid'],
            'transactions.*.customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'transactions.*.customer_voucher_id' => ['nullable', 'integer', 'exists:customer_vouchers,id'],
            'transactions.*.discount' => ['nullable', 'integer', 'min:0'],
            'transactions.*.shipping_cost' => ['nullable', 'integer', 'min:0'],
            'transactions.*.courier' => ['nullable', 'string', 'max:100'],
            'transactions.*.redeem_points' => ['nullable', 'integer', 'min:0'],
            'transactions.*.cash' => ['nullable', 'numeric', 'min:0'],
            'transactions.*.payment_method' => ['nullable', 'in:cash,pay_later,bank_transfer,split'],
            'transactions.*.tenders' => ['nullable', 'array', 'max:2'],
            'transactions.*.tenders.*.method' => ['required', 'string', 'in:cash,bank_transfer,midtrans,xendit,qris'],
            'transactions.*.tenders.*.amount' => ['required', 'integer', 'min:1'],
            'transactions.*.tenders.*.cash_received' => ['nullable', 'integer', 'min:0'],
            'transactions.*.tenders.*.bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'transactions.*.bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'transactions.*.pay_later' => ['nullable', 'boolean'],
            'transactions.*.due_date' => ['nullable', 'date'],
            'transactions.*.order_type' => ['nullable', 'in:in_store,takeaway,delivery'],
            'transactions.*.note' => ['nullable', 'string', 'max:1000'],
            'transactions.*.items' => ['required', 'array', 'min:1'],
            'transactions.*.items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'transactions.*.items.*.qty' => ['required', 'numeric', 'min:0.01'],
            'transactions.*.items.*.unit_id' => ['nullable', 'integer', 'exists:units,id'],
        ];
    }
}
