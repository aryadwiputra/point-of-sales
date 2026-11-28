<?php

namespace App\Http\Requests\PriceList;

use App\Models\PriceList;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdatePriceListItemRequest extends FormRequest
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
        return [
            'product_id' => ['required', 'exists:products,id'],
            'price' => ['required', 'numeric', 'min:0'],
        ];
    }
}
