<?php

namespace App\Jobs;

use App\Models\CustomerCampaignLog;
use App\Models\Outlet;
use App\Services\CrmAutomationService;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendWhatsAppMessage implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 60;

    public function __construct(
        public readonly string $target,
        public readonly string $message,
        public readonly ?int $outletId = null,
        public readonly ?int $campaignLogId = null,
    ) {}

    public function handle(WhatsAppService $whatsAppService, CrmAutomationService $crmAutomationService): void
    {
        $outlet = $this->outletId ? Outlet::find($this->outletId) : null;

        if (! $whatsAppService->send($this->target, $this->message, $outlet)) {
            return;
        }

        if ($this->campaignLogId) {
            $log = CustomerCampaignLog::find($this->campaignLogId);

            if ($log) {
                $crmAutomationService->markLog($log, CustomerCampaignLog::STATUS_SENT);
            }
        }
    }
}
