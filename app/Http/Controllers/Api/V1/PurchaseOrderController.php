<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\DocumentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PurchaseOrder\StorePurchaseOrderRequest;
use App\Http\Traits\ApiResponder;
use App\Models\PurchaseOrder;
use App\Queries\PurchaseOrders\PurchaseOrderQuery;
use App\Services\PurchaseOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseOrderController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly PurchaseOrderService $purchaseOrderService,
        private readonly PurchaseOrderQuery $purchaseOrderQuery,
    ) {}

    /**
     * GET /api/v1/purchase-orders
     * Paginated purchase order list with filters.
     */
    public function listOrders(Request $request): JsonResponse
    {
        $filters = [
            'status' => $request->input('status'),
            'supplier' => $request->input('supplier'),
            'search' => $request->input('search'),
        ];

        $orders = $this->purchaseOrderQuery
            ->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($orders);
    }

    /**
     * GET /api/v1/purchase-orders/create
     * Reference data (suppliers, products, warehouses) for creating an order.
     */
    public function createData(Request $request): JsonResponse
    {
        return $this->ok($this->purchaseOrderQuery->createData($request->user()));
    }

    /**
     * POST /api/v1/purchase-orders
     * Create a purchase order.
     */
    public function storeOrder(StorePurchaseOrderRequest $request): JsonResponse
    {
        $data = $request->validated();

        $order = $this->purchaseOrderService->createOrder($data, $data['items'], $request->user()->id);

        return $this->created($this->purchaseOrderQuery->orderDetail($order), 'Purchase order berhasil dibuat.');
    }

    /**
     * GET /api/v1/purchase-orders/{purchaseOrder}
     * Purchase order detail.
     */
    public function showOrder(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);

        return $this->ok($this->purchaseOrderQuery->orderDetail($purchaseOrder));
    }

    /**
     * POST /api/v1/purchase-orders/{purchaseOrder}/place
     * Place a draft purchase order.
     */
    public function placeOrderApi(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);
        if ($purchaseOrder->status !== DocumentStatus::Draft) {
            return $this->error('Hanya PO dengan status draft yang bisa dipesan.', 422);
        }

        $this->purchaseOrderService->placeOrder($purchaseOrder);

        return $this->ok($this->purchaseOrderQuery->orderDetail($purchaseOrder->fresh()), 'Purchase order berhasil dipesan.');
    }

    /**
     * POST /api/v1/purchase-orders/{purchaseOrder}/cancel
     * Cancel a purchase order.
     */
    public function cancelOrderApi(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);
        if (! in_array($purchaseOrder->status, [DocumentStatus::Draft, DocumentStatus::Ordered, DocumentStatus::PartialReceived], true)) {
            return $this->error('PO tidak dapat dibatalkan.', 422);
        }

        $this->purchaseOrderService->cancelOrder($purchaseOrder);

        return $this->ok(null, 'Purchase order dibatalkan.');
    }
}
