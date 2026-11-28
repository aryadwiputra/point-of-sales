<?php

namespace App\Queries\GoodsReceivings;

use App\Models\GoodsReceiving;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Pagination\LengthAwarePaginator;

class GoodsReceivingQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $query = GoodsReceiving::with([
            'purchaseOrder:id,document_number,status',
            'supplier:id,name',
            'receiver:id,name',
        ])->whereIn('warehouse_id', $warehouseIds)->orderByDesc('received_at');

        $query->when($filters['search'], fn ($q, $s) => $q->where('document_number', 'like', "%{$s}%"))
            ->when($filters['purchase_order_id'], fn ($q, $id) => $q->where('purchase_order_id', $id));

        return $query->paginate($perPage)->withQueryString();
    }

    public function createData(User $user, ?int $purchaseOrderId): array
    {
        $orders = PurchaseOrder::with([
            'supplier:id,name',
            'items.product:id,title,sku',
        ])->whereIn('status', ['ordered', 'partial_received'])
            ->where(function ($query) use ($user) {
                $ids = $this->outletAccessService->warehousesFor($user)->pluck('id');
                $query->whereIn('warehouse_id', $ids)->orWhereNull('warehouse_id');
            })
            ->orderByDesc('created_at')
            ->get();

        if ($purchaseOrderId) {
            $orders = $orders->where('id', $purchaseOrderId);
        }

        return ['orders' => $orders];
    }

    public function ensureCanView(User $user, GoodsReceiving $goodsReceiving): void
    {
        $warehouse = $goodsReceiving->warehouse_id ? $goodsReceiving->warehouse : null;
        abort_unless($this->outletAccessService->canUseWarehouse($user, $warehouse), 404);
    }

    public function receivingDetail(GoodsReceiving $goodsReceiving): array
    {
        $goodsReceiving->load([
            'purchaseOrder:id,document_number,status',
            'supplier:id,name',
            'items.product:id,title,sku',
            'items.purchaseOrderItem:id,unit_price',
            'receiver:id,name',
        ]);

        return $goodsReceiving->toArray();
    }
}
