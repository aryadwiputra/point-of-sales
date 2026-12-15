<?php

namespace App\Http\Requests\Products;

use Illuminate\Foundation\Http\FormRequest;

class DestroyProductGalleryImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('products-edit');
    }

    public function rules(): array
    {
        return [];
    }
}
