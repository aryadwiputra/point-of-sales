<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Queries\Crm\CrmReminderQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CrmReminderController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CrmReminderQuery $crmReminderQuery,
    ) {}

    /**
     * GET /api/v1/crm-reminders
     */
    public function listReminders(Request $request): JsonResponse
    {
        $campaigns = $this->crmReminderQuery->paginate($request, [
            'type' => $request->input('type'),
            'status' => $request->input('status'),
        ], $this->perPage());

        return $this->paginated($campaigns);
    }
}
