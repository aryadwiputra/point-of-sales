<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Webhook\StoreWebhookEndpointRequest;
use App\Http\Requests\Webhook\UpdateWebhookEndpointRequest;
use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use App\Services\AuditLogService;
use App\Services\WebhookService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class WebhookEndpointController extends Controller
{
    public function __construct(
        private readonly WebhookService $webhookService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(): Response
    {
        $endpoints = WebhookEndpoint::query()
            ->withCount('deliveries')
            ->orderBy('name')
            ->get()
            ->map(fn (WebhookEndpoint $endpoint) => [
                'id' => $endpoint->id,
                'name' => $endpoint->name,
                'url' => $endpoint->url,
                'secret' => $endpoint->secret,
                'events' => $endpoint->events ?? [],
                'description' => $endpoint->description,
                'is_active' => (bool) $endpoint->is_active,
                'last_success_at' => $endpoint->last_success_at?->toISOString(),
                'last_failure_at' => $endpoint->last_failure_at?->toISOString(),
                'deliveries_count' => $endpoint->deliveries_count,
                'created_at' => $endpoint->created_at?->toISOString(),
            ]);

        $deliveries = WebhookDelivery::query()
            ->with('endpoint:id,name')
            ->latest('id')
            ->limit(20)
            ->get()
            ->map(fn (WebhookDelivery $delivery) => [
                'id' => $delivery->id,
                'endpoint_id' => $delivery->webhook_endpoint_id,
                'endpoint_name' => $delivery->endpoint?->name,
                'event' => $delivery->event,
                'delivery_uuid' => $delivery->delivery_uuid,
                'attempts' => (int) $delivery->attempts,
                'response_status' => $delivery->response_status !== null ? (int) $delivery->response_status : null,
                'last_error' => $delivery->last_error,
                'delivered_at' => $delivery->delivered_at?->toISOString(),
                'failed_at' => $delivery->failed_at?->toISOString(),
                'created_at' => $delivery->created_at?->toISOString(),
            ]);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Webhooks'), [
            'endpoints' => $endpoints,
            'deliveries' => $deliveries,
            'events' => WebhookEndpoint::EVENTS,
        ]);
    }

    public function store(StoreWebhookEndpointRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        WebhookEndpoint::create([
            'name' => $validated['name'],
            'url' => $validated['url'],
            'events' => array_values($validated['events']),
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'secret' => filled($validated['secret'] ?? null)
                ? $validated['secret']
                : WebhookEndpoint::generateSecret(),
        ]);

        return back()->with('success', 'Webhook berhasil ditambahkan.');
    }

    public function update(UpdateWebhookEndpointRequest $request, WebhookEndpoint $webhook): RedirectResponse
    {
        $validated = $request->validated();

        if (array_key_exists('events', $validated)) {
            $validated['events'] = array_values($validated['events']);
        }

        if (array_key_exists('secret', $validated) && blank($validated['secret'])) {
            unset($validated['secret']);
        }

        $webhook->update($validated);

        return back()->with('success', 'Webhook berhasil diperbarui.');
    }

    public function destroy(WebhookEndpoint $webhook): RedirectResponse
    {
        $webhook->delete();

        return back()->with('success', 'Webhook berhasil dihapus.');
    }

    public function test(WebhookEndpoint $webhook): RedirectResponse
    {
        $this->webhookService->sendTest($webhook);

        return back()->with('success', 'Test webhook dikirim.');
    }

    /**
     * Jadwalkan ulang satu pengiriman manual dari UI (retry failed/pending).
     */
    public function retryDelivery(WebhookDelivery $delivery): RedirectResponse
    {
        if ($delivery->delivered_at) {
            return back()->with('error', 'Pengiriman sudah berhasil sebelumnya.');
        }

        $this->webhookService->retryDelivery($delivery);

        $this->auditLogService->log(
            event: 'webhook_delivery.retried',
            module: 'webhook_deliveries',
            auditable: $delivery,
            description: 'Pengiriman webhook dijadwalkan ulang secara manual.',
            after: [
                'delivery_uuid' => $delivery->delivery_uuid,
                'event' => $delivery->event,
                'endpoint' => $delivery->endpoint?->name,
            ],
        );

        return back()->with('success', 'Pengiriman webhook dijadwalkan ulang.');
    }
}
