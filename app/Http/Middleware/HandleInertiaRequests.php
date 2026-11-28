<?php

namespace App\Http\Middleware;

use App\Support\Inertia\SharedProps;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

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
