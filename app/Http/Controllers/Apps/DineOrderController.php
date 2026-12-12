<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\DineOrder;
use App\Queries\Dine\DineOrderQuery;
use App\Services\DineOrderService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DineOrderController extends Controller
{
    public function __construct(
        protected DineOrderService $service,
        protected readonly DineOrderQuery $dineOrderQuery,
    ) {}

    public function index(Request $request)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/DineIn/Orders/Index'), [
            'orders' => $this->dineOrderQuery->listForRequest($request),
        ]);
    }

    public function accept(Request $request, DineOrder $dineOrder)
    {
        $this->dineOrderQuery->ensureOutletAccess($request, $dineOrder);
        $this->service->accept($dineOrder);

        return back()->with('success', 'Pesanan diterima dan siap diproses di kasir.');
    }

    public function reject(Request $request, DineOrder $dineOrder)
    {
        $this->dineOrderQuery->ensureOutletAccess($request, $dineOrder);
        $this->service->reject($dineOrder, $request->input('reason'));

        return back()->with('success', 'Pesanan ditolak.');
    }
}
