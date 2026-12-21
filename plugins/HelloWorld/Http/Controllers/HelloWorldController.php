<?php

namespace Plugins\HelloWorld\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use Illuminate\Http\JsonResponse;
use Plugins\HelloWorld\HelloWorldEvent;

/**
 * Bundled example plugin endpoint (Fase D v3.3).
 *
 * GET /api/v1/hello-world returns a greeting and fires HelloWorldEvent so the
 * extension points (route + event) are both observable.
 */
class HelloWorldController extends Controller
{
    use ApiResponder;

    /**
     * GET /api/v1/hello-world
     *
     * @example "Halo, Dikasir!"
     */
    public function index(): JsonResponse
    {
        // DatabaseStore::increment returns false when the key is missing, so
        // seed it first; the hit counter survives cache flushes as a row.
        $key = 'plugins.hello_world.hits';
        if (! cache()->has($key)) {
            cache()->forever($key, 0);
        }

        $hits = (int) cache()->increment($key);

        event(new HelloWorldEvent(greeting: 'Halo, Dikasir!', hits: $hits));

        return $this->ok([
            'message' => 'Halo, Dikasir!',
            'hits' => $hits,
            'plugin' => 'hello-world',
        ]);
    }
}
