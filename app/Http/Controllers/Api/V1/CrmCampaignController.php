<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CrmCampaign\SaveCrmCampaignRequest;
use App\Http\Traits\ApiResponder;
use App\Models\CustomerCampaign;
use App\Models\CustomerCampaignLog;
use App\Models\Receivable;
use App\Models\Transaction;
use App\Queries\Crm\CrmCampaignQuery;
use App\Services\CrmAutomationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CrmCampaignController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CrmAutomationService $crmAutomationService,
        private readonly CrmCampaignQuery $crmCampaignQuery,
    ) {}

    /**
     * GET /api/v1/crm-campaigns
     */
    public function listCampaigns(Request $request): JsonResponse
    {
        $campaigns = $this->crmCampaignQuery->paginate($request, [
            'type' => $request->input('type'),
            'status' => $request->input('status'),
        ], $this->perPage());

        return $this->paginated($campaigns);
    }

    /**
     * GET /api/v1/crm-campaigns/create
     */
    public function createData(): JsonResponse
    {
        return $this->ok([
            'audience_options' => $this->crmAutomationService->audienceOptions(),
        ]);
    }

    /**
     * POST /api/v1/crm-campaigns
     */
    public function storeCampaign(SaveCrmCampaignRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $validated['outlet_id'] = $this->crmCampaignQuery->activeOutlet($request)?->id;
        $campaign = $this->crmAutomationService->createCampaign($validated, $request->user()->id);

        if (! $request->boolean('save_as_draft')) {
            $campaign = $this->crmAutomationService->processCampaign($campaign);
        }

        return $this->created($campaign);
    }

    /**
     * GET /api/v1/crm-campaigns/{crmCampaign}
     */
    public function showCampaign(CustomerCampaign $crmCampaign): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $crmCampaign), 404);

        return $this->ok($this->crmCampaignQuery->loadForShow($crmCampaign));
    }

    /**
     * PUT /api/v1/crm-campaigns/{crmCampaign}
     */
    public function updateCampaign(SaveCrmCampaignRequest $request, CustomerCampaign $crmCampaign): JsonResponse
    {
        $validated = $request->validated();
        $crmCampaign = $this->crmAutomationService->updateCampaign($crmCampaign, $validated);

        return $this->ok($crmCampaign);
    }

    /**
     * DELETE /api/v1/crm-campaigns/{crmCampaign}
     */
    public function destroyCampaign(CustomerCampaign $crmCampaign): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $crmCampaign), 404);

        $crmCampaign->delete();

        return $this->noContent();
    }

    /**
     * POST /api/v1/crm-campaigns/{crmCampaign}/process
     */
    public function processCampaign(CustomerCampaign $crmCampaign): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $crmCampaign), 404);

        return $this->ok($this->crmAutomationService->processCampaign($crmCampaign));
    }

    /**
     * POST /api/v1/crm-campaigns/{crmCampaign}/cancel
     */
    public function cancelCampaign(CustomerCampaign $crmCampaign): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $crmCampaign), 404);

        return $this->ok($this->crmAutomationService->cancelCampaign($crmCampaign));
    }

    /**
     * POST /api/v1/crm-campaign-logs/{log}/mark-sent
     */
    public function markLogSent(CustomerCampaignLog $log): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $log->campaign), 404);

        $this->crmAutomationService->markLog($log, CustomerCampaignLog::STATUS_SENT);

        return $this->ok(['marked' => CustomerCampaignLog::STATUS_SENT]);
    }

    /**
     * POST /api/v1/crm-campaign-logs/{log}/skip
     */
    public function markLogSkipped(CustomerCampaignLog $log): JsonResponse
    {
        abort_unless($this->crmCampaignQuery->canUse(request()->user(), $log->campaign), 404);

        $this->crmAutomationService->markLog($log, CustomerCampaignLog::STATUS_SKIPPED);

        return $this->ok(['marked' => CustomerCampaignLog::STATUS_SKIPPED]);
    }

    /**
     * POST /api/v1/crm-campaigns/share-transaction/{transaction}
     */
    public function shareTransaction(Transaction $transaction, Request $request): JsonResponse
    {
        abort_unless(
            $this->crmCampaignQuery->canUseWarehouse($request->user(), $transaction->warehouse),
            404
        );

        $campaign = $this->crmAutomationService->createInvoiceShareCampaignForTransaction($transaction, $request->user()->id);

        return $this->created($campaign);
    }

    /**
     * POST /api/v1/crm-campaigns/share-receivable/{receivable}
     */
    public function shareReceivable(Receivable $receivable, Request $request): JsonResponse
    {
        abort_unless(
            $this->crmCampaignQuery->canUseWarehouse($request->user(), $receivable->transaction?->warehouse),
            404
        );

        $campaign = $this->crmAutomationService->createInvoiceShareCampaignForReceivable($receivable, $request->user()->id);

        return $this->created($campaign);
    }
}
