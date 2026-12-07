<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Queries\Reports\InsightsReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdvancedSalesInsightsController extends Controller
{
    use ApiResponder;

    public function __construct(
        protected readonly InsightsReport $insightsReport,
    ) {}

    /**
     * GET /api/v1/reports/insights
     */
    public function insights(Request $request): JsonResponse
    {
        return $this->ok($this->insightsReport->forRequest($request));
    }
}
