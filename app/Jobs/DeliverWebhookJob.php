<?php

namespace App\Jobs;

use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class DeliverWebhookJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public const MAX_ATTEMPTS = 3;

    /**
     * Jeda (detik) sebelum percobaan berikutnya.
     */
    public const BACKOFF_SECONDS = [10, 60];

    public const TIMEOUT_SECONDS = 5;

    public function __construct(
        public readonly int $deliveryId,
    ) {}

    public function handle(): void
    {
        $delivery = WebhookDelivery::query()->with('endpoint')->find($this->deliveryId);

        if (! $delivery || ! $delivery->endpoint || $delivery->delivered_at) {
            return;
        }

        $endpoint = $delivery->endpoint;
        $attempts = $delivery->attempts + 1;
        $body = json_encode($delivery->payload ?? [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $timestamp = (string) now()->timestamp;
        $signature = 'sha256='.hash_hmac('sha256', $timestamp.'.'.$body, (string) $endpoint->secret);

        try {
            $response = Http::timeout(self::TIMEOUT_SECONDS)
                ->withHeaders([
                    'User-Agent' => 'Dikasir-Webhook/1.0',
                    'X-Webhook-Event' => $delivery->event,
                    'X-Webhook-Delivery' => $delivery->delivery_uuid,
                    'X-Webhook-Timestamp' => $timestamp,
                    'X-Webhook-Signature' => $signature,
                ])
                ->withBody($body, 'application/json')
                ->post($endpoint->url);
        } catch (Throwable $e) {
            $this->recordFailure($delivery, $endpoint, $attempts, null, $e->getMessage());

            return;
        }

        if ($response->successful()) {
            $delivery->update([
                'attempts' => $attempts,
                'response_status' => $response->status(),
                'response_body' => Str::limit($response->body(), 2000, ''),
                'last_error' => null,
                'delivered_at' => now(),
                'failed_at' => null,
            ]);
            $endpoint->forceFill(['last_success_at' => now()])->saveQuietly();

            return;
        }

        $this->recordFailure(
            $delivery,
            $endpoint,
            $attempts,
            $response->status(),
            Str::limit($response->body(), 500, ''),
        );
    }

    private function recordFailure(
        WebhookDelivery $delivery,
        WebhookEndpoint $endpoint,
        int $attempts,
        ?int $status,
        ?string $error,
    ): void {
        $exhausted = $attempts >= self::MAX_ATTEMPTS;

        $delivery->update([
            'attempts' => $attempts,
            'response_status' => $status,
            'response_body' => $status !== null ? $error : $delivery->response_body,
            'last_error' => $error ?: 'Webhook request failed',
            'failed_at' => $exhausted ? now() : null,
        ]);

        $endpoint->forceFill(['last_failure_at' => now()])->saveQuietly();

        if (! $exhausted) {
            $delay = self::BACKOFF_SECONDS[$attempts - 1] ?? end(self::BACKOFF_SECONDS);
            static::dispatch($this->deliveryId)->delay(now()->addSeconds($delay));
        }
    }
}
