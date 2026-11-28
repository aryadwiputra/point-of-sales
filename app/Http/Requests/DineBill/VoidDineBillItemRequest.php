<?php

namespace App\Http\Requests\DineBill;

use App\Models\DineBill;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class VoidDineBillItemRequest extends FormRequest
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
            'reason' => ['required', 'string', 'max:255'],
        ];
    }
}
