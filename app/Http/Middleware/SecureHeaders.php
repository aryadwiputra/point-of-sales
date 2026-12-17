<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecureHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set(
            'Permissions-Policy',
            'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=()'
        );

        if ($request->is('login', 'setup', 'dashboard', 'dashboard/*', 'share/*', 'portal/*', 'dine/*', 'password/*')) {
            $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
        }

        // HSTS only over HTTPS in production to avoid locking out plain-HTTP dev.
        if ($request->secure() && app()->environment('production')) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        // CSP is now enforced. Inline scripts are covered by 'unsafe-inline'
        // (Ziggy routes, Inertia bootstrap, theme bootstrap, JSON-LD) because
        // they are server-rendered with escaped data; Vite modules load from
        // 'self' (or the dev server on :5173 locally).
        $response->headers->set('Content-Security-Policy', $this->contentSecurityPolicy());

        return $response;
    }

    private function contentSecurityPolicy(): string
    {
        $scriptSources = ["'self'", "'unsafe-inline'", "'unsafe-eval'"];
        $connectSources = ["'self'"];

        if (app()->environment('local')) {
            $viteOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173'];
            $scriptSources = array_merge($scriptSources, $viteOrigins);
            $connectSources = array_merge($connectSources, $viteOrigins, [
                'ws://127.0.0.1:5173',
                'ws://localhost:5173',
            ]);
        }

        $directives = [
            "default-src 'self'",
            "base-uri 'self'",
            "object-src 'none'",
            "frame-ancestors 'none'",
            "img-src 'self' data: blob:",
            "font-src 'self' data: https://fonts.gstatic.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            'script-src '.implode(' ', $scriptSources),
            'connect-src '.implode(' ', $connectSources),
        ];

        return implode('; ', $directives);
    }
}
