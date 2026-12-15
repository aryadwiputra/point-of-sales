<?php

namespace App\Http\Requests\Products;

use Illuminate\Foundation\Http\FormRequest;

class StoreProductGalleryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('products-edit');
    }

    public function rules(): array
    {
        return [
            'images' => ['required', 'array', 'min:1', 'max:10'],
            'images.*' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
            'primary_index' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
