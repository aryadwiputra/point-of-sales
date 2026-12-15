<?php

namespace App\Http\Requests\Products;

use App\Data\Products\ProductVariantData;
use App\Models\ProductVariant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateProductVariantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('products-edit');
    }

    public function rules(): array
    {
        $variant = $this->route('variant');
        $variantId = is_object($variant) ? $variant->id : (int) $variant;

        return [
            'sku' => ['required', 'string', 'max:100', Rule::unique('product_variants', 'sku')->ignore($variantId)],
            'barcode' => ['nullable', 'string', 'max:100', Rule::unique('product_variants', 'barcode')->ignore($variantId)],
            'options' => ['required', 'array', 'min:1'],
            'options.*' => ['required', 'string', 'max:100'],
            'buy_price' => ['required', 'integer', 'min:0'],
            'sell_price' => ['required', 'integer', 'min:0'],
            'stock' => ['required', 'integer', 'min:0'],
            'warehouse_id' => ['nullable', 'integer', Rule::exists('warehouses', 'id')],
            'image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $product = $this->route('product');
            $productId = is_object($product) ? $product->id : (int) $product;
            $variant = $this->route('variant');
            $variantId = is_object($variant) ? $variant->id : (int) $variant;

            [$normalized, $signature] = ProductVariant::normalizeOptions($this->input('options', []));

            if ($normalized === [] || $signature === '') {
                $validator->errors()->add('options', 'At least one non-empty variant option is required.');

                return;
            }

            $exists = ProductVariant::where('product_id', $productId)
                ->where('option_signature', $signature)
                ->where('id', '!=', $variantId)
                ->exists();

            if ($exists) {
                $validator->errors()->add('options', 'A variant with this option combination already exists.');
            }
        });
    }

    public function toDto(): ProductVariantData
    {
        $product = $this->route('product');
        $productId = is_object($product) ? $product->id : (int) $product;
        [$normalized, $signature] = ProductVariant::normalizeOptions($this->input('options', []));

        return new ProductVariantData(
            productId: $productId,
            sku: (string) $this->validated('sku'),
            barcode: $this->validated('barcode'),
            options: $normalized,
            optionSignature: $signature,
            buyPrice: (int) $this->validated('buy_price'),
            sellPrice: (int) $this->validated('sell_price'),
            stock: (int) $this->validated('stock'),
            warehouseId: $this->validated('warehouse_id') ? (int) $this->validated('warehouse_id') : null,
            image: $this->file('image'),
        );
    }
}
