<?php

namespace App\Http\Requests\DineSession;

use App\Models\DiningTable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class OpenDineSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $dineTable = $this->route('dineTable') ?? $this->route('dine_table');

        if (! $dineTable) {
            return true;
        }

        if (! $dineTable instanceof DiningTable) {
            $dineTable = DiningTable::query()->find($dineTable);
        }

        abort_if(! $dineTable, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $dineTable), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'guest_count' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
