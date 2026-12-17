<?php

namespace Tests\Feature\Webhooks;

use App\Models\User;
use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WebhookEventApiTest extends TestCase
{
    use RefreshDatabase;

    private function actingWithAbilities(array $abilities): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user, $abilities);

        return $user;
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'ERP Internal',
            'url' => 'https://example.test/webhooks/dikasir',
            'events' => [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED, WebhookEndpoint::EVENT_STOCK_UPDATED],
            'description' => 'Integrasi ERP',
            'is_active' => true,
        ], $overrides);
    }

    public function test_index_requires_webhooks_access_ability(): void
    {
        $this->actingWithAbilities([]);

        $this->getJson('/api/v1/webhooks')->assertForbidden();

        $this->actingWithAbilities(['webhooks-access']);

        $this->getJson('/api/v1/webhooks')->assertOk();
    }

    public function test_store_requires_webhooks_create_ability(): void
    {
        $this->actingWithAbilities(['webhooks-access']);

        $this->postJson('/api/v1/webhooks', $this->payload())->assertForbidden();

        $this->actingWithAbilities(['webhooks-create']);

        $this->postJson('/api/v1/webhooks', $this->payload())->assertCreated();
    }

    public function test_store_validates_url_and_events(): void
    {
        $this->actingWithAbilities(['webhooks-create', 'webhooks-access']);

        $this->postJson('/api/v1/webhooks', [
            'name' => 'Invalid',
            'url' => 'ftp://example.test/hook',
            'events' => ['unknown.event'],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['url', 'events.0']);

        $this->postJson('/api/v1/webhooks', [
            'name' => 'No Events',
            'url' => 'https://example.test/hook',
            'events' => [],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['events']);
    }

    public function test_store_generates_secret_and_persists_encrypted(): void
    {
        $this->actingWithAbilities(['webhooks-create', 'webhooks-access']);

        $payload = $this->payload();
        unset($payload['is_active']);

        $response = $this->postJson('/api/v1/webhooks', $payload);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'ERP Internal')
            ->assertJsonPath('data.url', 'https://example.test/webhooks/dikasir')
            ->assertJsonPath('data.events', [
                WebhookEndpoint::EVENT_TRANSACTION_COMPLETED,
                WebhookEndpoint::EVENT_STOCK_UPDATED,
            ]);

        $secret = $response->json('data.secret');
        $this->assertIsString($secret);
        $this->assertStringStartsWith('whsec_', $secret);

        $endpoint = WebhookEndpoint::firstOrFail();
        $this->assertSame($secret, $endpoint->secret);
        $this->assertNotSame($secret, DB::table('webhook_endpoints')->value('secret'));
        $this->assertTrue($endpoint->is_active);
    }

    public function test_store_accepts_custom_secret(): void
    {
        $this->actingWithAbilities(['webhooks-create']);

        $this->postJson('/api/v1/webhooks', $this->payload([
            'secret' => 'custom-secret-1234567890',
        ]))->assertCreated()->assertJsonPath('data.secret', 'custom-secret-1234567890');
    }

    public function test_show_update_keeps_secret_blank_and_rotates_when_filled(): void
    {
        $endpoint = WebhookEndpoint::create([
            'name' => 'Existing',
            'url' => 'https://example.test/old',
            'secret' => 'initial-secret-1234567890',
            'events' => [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
            'is_active' => true,
        ]);

        $this->actingWithAbilities(['webhooks-access', 'webhooks-update']);

        $this->getJson("/api/v1/webhooks/{$endpoint->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Existing');

        $this->patchJson("/api/v1/webhooks/{$endpoint->id}", [
            'name' => 'Renamed',
            'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
            'is_active' => false,
            'secret' => '',
        ])->assertOk()
            ->assertJsonPath('data.name', 'Renamed')
            ->assertJsonPath('data.secret', 'initial-secret-1234567890')
            ->assertJsonPath('data.is_active', false);

        $this->patchJson("/api/v1/webhooks/{$endpoint->id}", [
            'secret' => 'rotated-secret-1234567890',
        ])->assertOk()->assertJsonPath('data.secret', 'rotated-secret-1234567890');

        $endpoint->refresh();
        $this->assertSame('Renamed', $endpoint->name);
        $this->assertSame([WebhookEndpoint::EVENT_STOCK_UPDATED], $endpoint->events);
        $this->assertFalse($endpoint->is_active);
        $this->assertSame('rotated-secret-1234567890', $endpoint->secret);
    }

    public function test_update_and_destroy_require_their_abilities(): void
    {
        $endpoint = WebhookEndpoint::create([
            'name' => 'Guarded',
            'url' => 'https://example.test/guarded',
            'secret' => 'guard-secret-1234567890',
            'events' => [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
            'is_active' => true,
        ]);

        $this->actingWithAbilities(['webhooks-access']);

        $this->putJson("/api/v1/webhooks/{$endpoint->id}", ['name' => 'Nope'])->assertForbidden();
        $this->deleteJson("/api/v1/webhooks/{$endpoint->id}")->assertForbidden();
        $this->postJson("/api/v1/webhooks/{$endpoint->id}/test")->assertForbidden();

        $this->actingWithAbilities(['webhooks-delete']);

        $this->deleteJson("/api/v1/webhooks/{$endpoint->id}")->assertNoContent();
        $this->assertDatabaseMissing('webhook_endpoints', ['id' => $endpoint->id]);
    }

    public function test_destroy_cascades_deliveries(): void
    {
        $endpoint = WebhookEndpoint::create([
            'name' => 'With Delivery',
            'url' => 'https://example.test/delivery',
            'secret' => 'delivery-secret-1234567890',
            'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
            'is_active' => true,
        ]);

        WebhookDelivery::create([
            'webhook_endpoint_id' => $endpoint->id,
            'event' => WebhookEndpoint::EVENT_STOCK_UPDATED,
            'delivery_uuid' => '11111111-1111-1111-1111-111111111111',
            'payload' => ['event' => 'stock.updated'],
        ]);

        $this->actingWithAbilities(['webhooks-delete']);

        $this->deleteJson("/api/v1/webhooks/{$endpoint->id}")->assertNoContent();
        $this->assertDatabaseMissing('webhook_deliveries', ['webhook_endpoint_id' => $endpoint->id]);
    }

    public function test_test_endpoint_sends_signed_delivery(): void
    {
        Http::fake([
            'https://example.test/*' => Http::response('ok', 200),
        ]);

        $endpoint = WebhookEndpoint::create([
            'name' => 'Test Target',
            'url' => 'https://example.test/hook',
            'secret' => 'test-secret-1234567890',
            'events' => [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
            'is_active' => true,
        ]);

        $this->actingWithAbilities(['webhooks-update']);

        $this->postJson("/api/v1/webhooks/{$endpoint->id}/test")
            ->assertOk()
            ->assertJsonPath('data.event', WebhookEndpoint::EVENT_TEST)
            ->assertJsonPath('data.attempts', 1);

        Http::assertSentCount(1);

        $delivery = WebhookDelivery::firstOrFail();
        $this->assertSame($endpoint->id, $delivery->webhook_endpoint_id);
        $this->assertSame(WebhookEndpoint::EVENT_TEST, $delivery->event);
        $this->assertNotNull($delivery->delivered_at);
        $this->assertNull($delivery->failed_at);
        $this->assertSame(200, $delivery->response_status);
    }

    public function test_deliveries_endpoint_lists_recent_deliveries(): void
    {
        $endpoint = WebhookEndpoint::create([
            'name' => 'History',
            'url' => 'https://example.test/history',
            'secret' => 'history-secret-1234567890',
            'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
            'is_active' => true,
        ]);

        foreach ([1, 2] as $index) {
            WebhookDelivery::create([
                'webhook_endpoint_id' => $endpoint->id,
                'event' => WebhookEndpoint::EVENT_STOCK_UPDATED,
                'delivery_uuid' => "00000000-0000-0000-0000-00000000000{$index}",
                'payload' => ['event' => 'stock.updated', 'seq' => $index],
                'attempts' => 1,
                'response_status' => 200,
                'delivered_at' => now(),
            ]);
        }

        $this->actingWithAbilities(['webhooks-access']);

        $this->getJson("/api/v1/webhooks/{$endpoint->id}/deliveries")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.payload.seq', 2);
    }
}
