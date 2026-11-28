<?php

namespace App\Http\Controllers\Apps\System;

use App\Http\Controllers\Controller;
use App\Http\Requests\Localization\SwitchLanguageRequest;
use Illuminate\Http\RedirectResponse;

class LanguageController extends Controller
{
    public function switch(SwitchLanguageRequest $request): RedirectResponse
    {
        $locale = $request->validated('locale');

        $request->session()->put('locale', $locale);

        if ($request->user()) {
            $request->user()->update(['locale' => $locale]);
        }

        cookie()->queue('locale', $locale, 60 * 24 * 365);

        return redirect()->back()->with('success', __('messages.language.changed'));
    }
}
