<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Queries\Reports\InsightsReport;
use Illuminate\Http\Request;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class AdvancedSalesInsightsController extends Controller
{
    public function __construct(
        private readonly InsightsReport $insightsReport,
    ) {}

    public function index(Request $request)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Reports/Insights'), $this->insightsReport->forRequest($request));
    }
}
