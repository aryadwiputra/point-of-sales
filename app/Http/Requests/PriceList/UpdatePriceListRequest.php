<?php

namespace App\Http\Requests\PriceList;

use App\Models\PriceList;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class UpdatePriceListRequest extends FormRequest
{
    public function authorize(): bool
    {
        $priceList = $this->route('priceList') ?? $this->route('price_list');

        if (! $priceList) {
            return true;
        }

        if (! $priceList instanceof PriceList) {
            $priceList = PriceList::query()->find($priceList);
        }

        abort_if(! $priceList, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $priceList), 404);

        return true;
    }

    public function rules(): array
    {
        $priceList = $this->route('priceList') ?? $this->route('price_list');

        return [
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:100', Rule::unique('price_lists', 'slug')->ignore($priceList->id)],
            'customer_scope' => ['required', Rule::in(['all', 'walk_in', 'registered', 'member', 'segment'])],
            'customer_segment_id' => ['nullable', 'exists:customer_segments,id'],
            'is_active' => ['boolean'],
            'priority' => ['integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
