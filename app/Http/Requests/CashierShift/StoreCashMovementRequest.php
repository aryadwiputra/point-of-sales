<?php

namespace App\Http\Requests\CashierShift;

use App\Models\CashierShift;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreCashMovementRequest extends FormRequest
{
    public function authorize(): bool
    {
        $cashierShift = $this->route('cashierShift') ?? $this->route('cashier_shift');

        if (! $cashierShift) {
            return true;
        }

        if (! $cashierShift instanceof CashierShift) {
            $cashierShift = CashierShift::query()->find($cashierShift);
        }

        abort_if(! $cashierShift, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $cashierShift), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:in,out'],
            'amount' => ['required', 'integer', 'min:1'],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
