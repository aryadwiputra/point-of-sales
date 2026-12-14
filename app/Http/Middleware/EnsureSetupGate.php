<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSetupGate
{
    /**
     * Gate halaman pra-instalasi: selama wizard belum diselesaikan hanya
     * /setup yang boleh dibuka; sisanya redirect ke wizard.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! Setting::getBool('app_setup_completed', false)) {
            return redirect()->route('setup.index');
        }

        return $next($request);
    }
}
