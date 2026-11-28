<?php

namespace Tests\Feature\Crm;

use App\Jobs\SendWhatsAppMessage;
use App\Models\Customer;
use App\Models\CustomerCampaign;
use App\Models\CustomerCampaignLog;
use App\Models\Setting;
use App\Models\User;
use App\Services\CrmAutomationService;
use App\Services\WhatsAppService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class QueuedCampaignTest extends TestCase
{
    use RefreshDatabase;

    public function test_campaign_processing_queues_whatsapp_send_without_marking_log_sent(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        $user->markEmailAsVerified();

        Setting::setForOutlet('wa_enabled', '1', null);
        Setting::setForOutlet('wa_service_url', 'http://wa.test', null);

        $customer = Customer::create([
            'name' => 'Customer Queued',
            'no_telp' => '628111000099',
            'address' => 'Jl. Queue Test',
            'loyalty_total_spent' => 0,
            'loyalty_transaction_count' => 0,
        ]);

        $this->mock(WhatsAppService::class, function ($mock) {
            $mock->shouldReceive('status')->andReturn(['connected' => true]);
            $mock->shouldReceive('send')->never();
        });

        Queue::fake();

        $service = app(CrmAutomationService::class);
        $campaign = $service->createCampaign([
            'name' => 'Campaign Queued',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'audience_filters' => ['customer_type' => 'all'],
            'message_template' => 'Halo {{name}}',
        ], $user->id);

        $processed = $service->processCampaign($campaign);

        Queue::assertPushed(SendWhatsAppMessage::class, function (SendWhatsAppMessage $job) use ($customer) {
            return $job->target === $customer->no_telp
                && $job->message === 'Halo Customer Queued'
                && $job->campaignLogId !== null;
        });

        $log = CustomerCampaignLog::query()->where('customer_id', $customer->id)->firstOrFail();

        $this->assertSame($log->id, $processed->logs->first()->id);
        $this->assertSame(CustomerCampaignLog::STATUS_READY_TO_SEND, $log->status);
        $this->assertNull($log->sent_at);
    }
}
