<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use App\Models\WebhookDelivery;
use App\Models\WebhookEndpoint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class WebhookSettingsPageTest extends TestCase
{
    use RefreshDatabase;

    private function userWith(array $permissions): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        foreach ($permissions as $permission) {
            $user->givePermissionTo(Permission::findOrCreate($permission, 'web'));
        }

        return $user;
    }

    public function test_webhooks_page_requires_permission(): void
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $this->actingAs($user)
            ->get(route('settings.webhooks.index'))
            ->assertForbidden();

        $viewer = $this->userWith(['webhooks-access']);

        $this->actingAs($viewer)
            ->get(route('settings.webhooks.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Settings/Webhooks')
                ->where('events', WebhookEndpoint::EVENTS)
                ->count('endpoints', 0));
    }

    public function test_webhooks_crud_and_test_delivery_via_dashboard(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        $manager = $this->userWith(['webhooks-access', 'webhooks-create', 'webhooks-update', 'webhooks-delete']);

        $this->actingAs($manager)
            ->post(route('settings.webhooks.store'), [
                'name' => 'ERP Internal',
                'url' => 'https://hooks.example.test/dashboard',
                'description' => 'Integrasi',
                'events' => [WebhookEndpoint::EVENT_TRANSACTION_COMPLETED],
                'is_active' => true,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $endpoint = WebhookEndpoint::firstOrFail();
        $this->assertStringStartsWith('whsec_', $endpoint->secret);

        $this->actingAs($manager)
            ->get(route('settings.webhooks.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Settings/Webhooks')
                ->where('endpoints.0.name', 'ERP Internal')
                ->count('endpoints', 1));

        $this->actingAs($manager)
            ->put(route('settings.webhooks.update', $endpoint), [
                'name' => 'ERP Updated',
                'url' => 'https://hooks.example.test/updated',
                'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
                'is_active' => false,
                'secret' => '',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $endpoint->refresh();
        $this->assertSame('ERP Updated', $endpoint->name);
        $this->assertSame([WebhookEndpoint::EVENT_STOCK_UPDATED], $endpoint->events);
        $this->assertFalse($endpoint->is_active);
        $this->assertStringStartsWith('whsec_', $endpoint->secret);

        $this->actingAs($manager)
            ->post(route('settings.webhooks.test', $endpoint))
            ->assertRedirect();

        $this->assertSame(1, WebhookDelivery::count());
        $this->assertSame(WebhookEndpoint::EVENT_TEST, WebhookDelivery::firstOrFail()->event);
        Http::assertSentCount(1);

        $this->actingAs($manager)
            ->delete(route('settings.webhooks.destroy', $endpoint))
            ->assertRedirect();

        $this->assertDatabaseMissing('webhook_endpoints', ['id' => $endpoint->id]);
    }

    public function test_manual_retry_endpoint_reschedules_and_audits(): void
    {
        Http::fake([
            'https://hooks.example.test/*' => Http::response('ok', 200),
        ]);

        $manager = $this->userWith(['webhooks-access', 'webhooks-update']);

        $endpoint = WebhookEndpoint::create([
            'name' => 'ERP',
            'url' => 'https://hooks.example.test/erp',
            'secret' => 's3cret',
            'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
            'is_active' => true,
        ]);

        $delivery = WebhookDelivery::create([
            'webhook_endpoint_id' => $endpoint->id,
            'event' => WebhookEndpoint::EVENT_STOCK_UPDATED,
            'delivery_uuid' => 'del-1',
            'payload' => ['event' => WebhookEndpoint::EVENT_STOCK_UPDATED],
            'attempts' => 3,
            'response_status' => 503,
            'last_error' => 'Service Unavailable',
            'failed_at' => now(),
        ]);

        $this->actingAs($manager)
            ->post(route('settings.webhooks.delivery.retry', $delivery))
            ->assertRedirect()
            ->assertSessionHas('success');

        $delivery->refresh();
        $this->assertSame(1, $delivery->attempts);
        $this->assertSame(200, $delivery->response_status);
        $this->assertNotNull($delivery->delivered_at);

        $this->assertDatabaseHas('audit_logs', [
            'event' => 'webhook_delivery.retried',
            'module' => 'webhook_deliveries',
            'auditable_id' => $delivery->id,
        ]);

        // Pengiriman yang sudah sukses tidak bisa di-retry.
        $this->actingAs($manager)
            ->post(route('settings.webhooks.delivery.retry', $delivery))
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertSame(1, $delivery->fresh()->attempts);
    }

    public function test_manual_retry_requires_webhooks_update_permission(): void
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->givePermissionTo(Permission::findOrCreate('webhooks-access', 'web'));

        $endpoint = WebhookEndpoint::create([
            'name' => 'ERP',
            'url' => 'https://hooks.example.test/erp',
            'secret' => 's3cret',
            'events' => [WebhookEndpoint::EVENT_STOCK_UPDATED],
            'is_active' => true,
        ]);

        $delivery = WebhookDelivery::create([
            'webhook_endpoint_id' => $endpoint->id,
            'event' => WebhookEndpoint::EVENT_STOCK_UPDATED,
            'delivery_uuid' => 'del-2',
            'payload' => [],
            'attempts' => 3,
            'failed_at' => now(),
        ]);

        $this->actingAs($user)
            ->post(route('settings.webhooks.delivery.retry', $delivery))
            ->assertForbidden();

        $this->assertSame(3, $delivery->fresh()->attempts);
    }

    public function test_webhooks_validation_rejects_bad_payload(): void
    {
        $manager = $this->userWith(['webhooks-access', 'webhooks-create']);

        $this->actingAs($manager)
            ->post(route('settings.webhooks.store'), [
                'name' => '',
                'url' => 'not-a-url',
                'events' => ['bogus.event'],
            ])
            ->assertSessionHasErrors(['name', 'url', 'events.0']);
    }
}
