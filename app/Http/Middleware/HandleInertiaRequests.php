<?php

namespace App\Http\Middleware;

use App\Support\Inertia\SharedProps;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    protected $withoutSsr = [
        'login',
        'forgot-password',
        'reset-password/*',
        'confirm-password',
        'setup',
        'dashboard',
        'dashboard/*',
        'share/*',
        'portal/*',
        'dine/*',
        'password/*',
    ];

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            ...app(SharedProps::class)->share($request),
        ];
    }
}
