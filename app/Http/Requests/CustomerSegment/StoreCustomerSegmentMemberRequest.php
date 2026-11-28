<?php

namespace App\Http\Requests\CustomerSegment;

use App\Models\CustomerSegment;
use Illuminate\Foundation\Http\FormRequest;

class StoreCustomerSegmentMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $segment = $this->route('customerSegment') ?? $this->route('customer_segment');

        if (! $segment) {
            return;
        }

        abort_if($segment->type !== CustomerSegment::TYPE_MANUAL, 422, 'Segment otomatis tidak dapat diubah manual.');
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'exists:customers,id'],
        ];
    }
}
