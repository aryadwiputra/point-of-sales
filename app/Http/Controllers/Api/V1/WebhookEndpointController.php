<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Webhook\StoreWebhookEndpointRequest;
use App\Http\Requests\Webhook\UpdateWebhookEndpointRequest;
use App\Http\Resources\WebhookDeliveryResource;
use App\Http\Resources\WebhookEndpointResource;
use App\Http\Traits\ApiResponder;
use App\Models\WebhookEndpoint;
use App\Services\WebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebhookEndpointController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly WebhookService $webhookService,
    ) {}

    /**
     * GET /api/v1/webhooks
     */
    public function index(Request $request): JsonResponse
    {
        $webhooks = WebhookEndpoint::query()
            ->withCount('deliveries')
            ->orderBy('name')
            ->paginate($this->perPage());

        return $this->paginated($webhooks, WebhookEndpointResource::collection($webhooks));
    }

    /**
     * POST /api/v1/webhooks
     */
    public function store(StoreWebhookEndpointRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $endpoint = WebhookEndpoint::create([
            'name' => $validated['name'],
            'url' => $validated['url'],
            'events' => array_values($validated['events']),
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'secret' => filled($validated['secret'] ?? null)
                ? $validated['secret']
                : WebhookEndpoint::generateSecret(),
        ]);

        return $this->created(new WebhookEndpointResource($endpoint), 'Webhook berhasil dibuat');
    }

    /**
     * GET /api/v1/webhooks/{webhook}
     */
    public function show(Request $request, WebhookEndpoint $webhook): JsonResponse
    {
        return $this->ok(new WebhookEndpointResource($webhook->loadCount('deliveries')));
    }

    /**
     * PUT/PATCH /api/v1/webhooks/{webhook}
     */
    public function update(UpdateWebhookEndpointRequest $request, WebhookEndpoint $webhook): JsonResponse
    {
        $validated = $request->validated();

        if (array_key_exists('events', $validated)) {
            $validated['events'] = array_values($validated['events']);
        }

        if (array_key_exists('secret', $validated) && blank($validated['secret'])) {
            unset($validated['secret']);
        }

        $webhook->update($validated);

        return $this->ok(new WebhookEndpointResource($webhook->fresh()->loadCount('deliveries')), 'Webhook berhasil diperbarui');
    }

    /**
     * DELETE /api/v1/webhooks/{webhook}
     */
    public function destroy(Request $request, WebhookEndpoint $webhook): JsonResponse
    {
        $webhook->delete();

        return $this->noContent();
    }

    /**
     * POST /api/v1/webhooks/{webhook}/test
     */
    public function test(Request $request, WebhookEndpoint $webhook): JsonResponse
    {
        $delivery = $this->webhookService->sendTest($webhook);

        return $this->ok(new WebhookDeliveryResource($delivery), 'Test webhook dikirim');
    }

    /**
     * GET /api/v1/webhooks/{webhook}/deliveries
     */
    public function deliveries(Request $request, WebhookEndpoint $webhook): JsonResponse
    {
        $deliveries = $webhook->deliveries()
            ->latest('id')
            ->paginate($this->perPage());

        return $this->paginated($deliveries, WebhookDeliveryResource::collection($deliveries));
    }
}
