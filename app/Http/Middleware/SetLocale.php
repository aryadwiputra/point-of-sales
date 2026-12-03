<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $availableLocales = ['id', 'en'];
        $defaultLocale = 'id';
        $locale = $request->query('lang');

        if (! in_array($locale, $availableLocales, true)) {
            $locale = null;
        }

        // Public marketing pages are URL-driven: base URL is Indonesian,
        // ?lang=en is English. Ignore browser, session, and profile locale so
        // canonical and hreflang always describe the URL that was requested.
        if ($locale === null && ! $this->isPublicPage($request)) {
            if ($request->user() && $request->user()->locale) {
                $locale = $request->user()->locale;
            } elseif ($request->session()->has('locale')) {
                $locale = $request->session()->get('locale');
            } elseif ($request->cookie('locale')) {
                $locale = $request->cookie('locale');
            }
        }

        if (! in_array($locale, $availableLocales, true)) {
            $locale = $defaultLocale;
        }

        app()->setLocale($locale);

        return $next($request);
    }

    private function isPublicPage(Request $request): bool
    {
        $path = trim($request->path(), '/');

        return $path === '' || in_array($path, ['fitur', 'dokumentasi', 'roadmap', 'kontribusi'], true);
    }
}
