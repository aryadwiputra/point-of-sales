<?php

namespace App\Http\Requests\Receivable;

use App\Models\Receivable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateCollectionNotesRequest extends FormRequest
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
            'collection_notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
