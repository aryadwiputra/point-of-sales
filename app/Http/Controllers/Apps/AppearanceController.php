<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Appearance\UpdateAppearanceAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Appearance\UpdateAppearanceRequest;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AppearanceController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render(Appearance::page($request->user(), 'Settings/Appearance'));
    }

    public function update(
        UpdateAppearanceRequest $request,
        UpdateAppearanceAction $action,
    ): RedirectResponse|HttpResponse {
        $action->execute($request->user(), $request->validated());

        if ($request->expectsJson()) {
            return response()->noContent();
        }

        return redirect()->route('appearance.edit');
    }

    public function updateMode(Request $request): HttpResponse
    {
        $data = $request->validate(['mode' => ['required', 'string', Rule::in(config('appearance.modes'))]]);
        $request->user()->forceFill(['appearance_mode' => $data['mode']])->save();

        return response()->noContent();
    }
}
