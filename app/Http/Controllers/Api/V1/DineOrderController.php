<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Models\DineOrder;
use App\Queries\Dine\DineOrderQuery;
use App\Services\DineOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DineOrderController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly DineOrderService $dineOrderService,
        private readonly DineOrderQuery $dineOrderQuery,
    ) {}

    /**
     * GET /api/v1/dine-orders
     */
    public function listOrders(Request $request): JsonResponse
    {
        return $this->ok(['orders' => $this->dineOrderQuery->listForRequest($request)]);
    }

    /**
     * POST /api/v1/dine-orders/{dineOrder}/accept
     */
    public function acceptOrder(Request $request, DineOrder $dineOrder): JsonResponse
    {
        $this->dineOrderQuery->ensureOutletAccess($request, $dineOrder);
        $this->dineOrderService->accept($dineOrder);

        return $this->ok($dineOrder->fresh(['table.area', 'items.product']));
    }

    /**
     * POST /api/v1/dine-orders/{dineOrder}/reject
     */
    public function rejectOrder(Request $request, DineOrder $dineOrder): JsonResponse
    {
        $this->dineOrderQuery->ensureOutletAccess($request, $dineOrder);
        $this->dineOrderService->reject($dineOrder, $request->input('reason'));

        return $this->ok($dineOrder->fresh(['table.area', 'items.product']));
    }
}
