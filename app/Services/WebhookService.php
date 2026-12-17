<?php

namespace App\Services;

use App\Jobs\DeliverWebhookJob;
use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use Illuminate\Support\Str;

class WebhookService
{
    /**
     * Kirim event ke semua endpoint aktif yang berlangganan event tersebut.
     * Mengembalikan jumlah delivery yang dijadwalkan.
     */
    public function dispatchEvent(string $event, array $data): int
    {
        $endpoints = WebhookEndpoint::query()
            ->where('is_active', true)
            ->get()
            ->filter(fn (WebhookEndpoint $endpoint) => $endpoint->receives($event));

        if ($endpoints->isEmpty()) {
            return 0;
        }

        $envelope = [
            'id' => (string) Str::uuid(),
            'event' => $event,
            'created_at' => now()->toIso8601String(),
            'data' => $data,
        ];

        foreach ($endpoints as $endpoint) {
            $delivery = $this->createDelivery($endpoint, $event, $envelope);
            DeliverWebhookJob::dispatch($delivery->id);
        }

        return $endpoints->count();
    }

    /**
     * Jadwalkan ulang pengiriman yang gagal/menunggu secara manual.
     * Attempts di-reset agar percobaan manual punya kuota penuh.
     * Pengiriman yang sudah sukses dikembalikan tanpa perubahan.
     */
    public function retryDelivery(WebhookDelivery $delivery): WebhookDelivery
    {
        if ($delivery->delivered_at) {
            return $delivery;
        }

        $delivery->update([
            'attempts' => 0,
            'failed_at' => null,
            'last_error' => null,
        ]);

        DeliverWebhookJob::dispatch($delivery->id);

        return $delivery->fresh();
    }

    /**
     * Kirim event uji ke satu endpoint (dipakai tombol "Test" / API test).
     */
    public function sendTest(WebhookEndpoint $endpoint): WebhookDelivery
    {
        $envelope = [
            'id' => (string) Str::uuid(),
            'event' => WebhookEndpoint::EVENT_TEST,
            'created_at' => now()->toIso8601String(),
            'data' => [
                'message' => 'Test webhook dari Dikasir.',
                'endpoint' => $endpoint->name,
            ],
        ];

        $delivery = $this->createDelivery($endpoint, WebhookEndpoint::EVENT_TEST, $envelope);
        DeliverWebhookJob::dispatch($delivery->id);

        return $delivery->fresh();
    }

    private function createDelivery(WebhookEndpoint $endpoint, string $event, array $payload): WebhookDelivery
    {
        return WebhookDelivery::create([
            'webhook_endpoint_id' => $endpoint->id,
            'event' => $event,
            'delivery_uuid' => (string) Str::uuid(),
            'payload' => $payload,
        ]);
    }
}
