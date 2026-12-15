<?php

namespace App\Http\Requests\Products;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductGalleryOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('products-edit');
    }

    public function rules(): array
    {
        $product = $this->route('product');
        $productId = is_object($product) ? $product->id : (int) $product;

        return [
            'ordered_ids' => ['required', 'array', 'min:1'],
            'ordered_ids.*' => [
                'integer',
                Rule::exists('product_images', 'id')->where('product_id', $productId),
            ],
            'primary_image_id' => [
                'nullable',
                'integer',
                Rule::exists('product_images', 'id')->where('product_id', $productId),
            ],
        ];
    }
}
