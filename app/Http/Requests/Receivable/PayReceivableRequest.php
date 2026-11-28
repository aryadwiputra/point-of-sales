<?php

namespace App\Http\Requests\Receivable;

use App\Models\Receivable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class PayReceivableRequest extends FormRequest
{
    public function authorize(): bool
    {
        $receivable = $this->route('receivable');

        if (! $receivable) {
            return true;
        }

        if (! $receivable instanceof Receivable) {
            $receivable = Receivable::query()->find($receivable);
        }

        abort_if(! $receivable, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $receivable), 404);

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
