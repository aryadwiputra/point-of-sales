<?php

namespace Plugins\HelloWorld\Providers;

use App\Support\Appearance\Appearance;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Plugins\HelloWorld\Http\Controllers\HelloWorldController;

/**
 * Bundled example plugin (Fase D v3.3).
 *
 * Demonstrates the extension points a plugin can use: an API route (registered
 * here via the plugin's own route file) and an event fired by its controller.
 * The route lives under `api/v1` so it shares the API middleware/abilities.
 */
class HelloWorldServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Theme extension point: the plugin registers a "hello" appearance
        // theme so accounts can select it alongside classic/modern.
        Appearance::registerTheme('hello');

        // Registered via the Route facade (not routes/api.php), so the API
        // prefix is applied explicitly to match the rest of the v1 surface.
        Route::prefix('api/v1')
            ->name('api.plugins.hello-world.')
            ->group(function () {
                Route::get('/hello-world', [HelloWorldController::class, 'index'])
                    ->middleware(['auth:sanctum', 'throttle:api'])
                    ->name('index');
            });
    }
}
