<?php

namespace App\Http\Requests\DineSession;

use App\Models\DineSession;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class MergeDineSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $dineSession = $this->route('dineSession') ?? $this->route('dine_session');

        if (! $dineSession) {
            return true;
        }

        if (! $dineSession instanceof DineSession) {
            $dineSession = DineSession::query()->find($dineSession);
        }

        abort_if(! $dineSession, 404);
        abort_unless(Gate::forUser($this->user())->allows('view', $dineSession), 404);

        return true;
    }

    public function rules(): array
    {
        return [
            'target_session_id' => ['required', 'integer', 'exists:dine_sessions,id'],
        ];
    }
}
