<?php

namespace App\Queries\PurchaseOrders;

use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class PurchaseOrderQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $query = PurchaseOrder::with([
            'supplier:id,name',
            'items',
            'creator:id,name',
        ])->where(function ($query) use ($warehouseIds) {
            $query->whereIn('warehouse_id', $warehouseIds)->orWhereNull('warehouse_id');
        })->withCount('items as items_count')
            ->orderByDesc('created_at');

        $query->when($filters['status'], fn ($q, $s) => $q->where('status', $s))
            ->when($filters['supplier'], fn ($q, $s) => $q->where('supplier_id', $s))
            ->when($filters['search'], fn ($q, $s) => $q->where('document_number', 'like', "%{$s}%"));

        return $query->paginate($perPage)->withQueryString();
    }

    public function createData(User $user): array
    {
        return [
            'suppliers' => Supplier::orderBy('name')->get(['id', 'name']),
            'products' => Product::orderBy('title')->get(['id', 'title', 'sku', 'buy_price', 'stock']),
            'warehouses' => $this->outletAccessService->warehousesFor($user),
        ];
    }

    public function orderDetail(PurchaseOrder $purchaseOrder): array
    {
        $purchaseOrder->load([
            'supplier:id,name,phone,email,address',
            'warehouse:id,code,name',
            'items.product:id,title,sku,image',
            'goodsReceivings' => function ($q) {
                $q->with('items.product:id,title,sku')->orderByDesc('received_at');
            },
            'creator:id,name',
            'payable:id,purchase_order_id,total,paid,status,document_number',
        ]);

        return $purchaseOrder->toArray();
    }

    public function ensureOrderAccess(User $user, PurchaseOrder $order): void
    {
        abort_unless(Gate::forUser($user)->allows('view', $order), 404);
    }
}
