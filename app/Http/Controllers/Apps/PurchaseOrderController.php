<?php

namespace App\Http\Controllers\Apps;

use App\Enums\DocumentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PurchaseOrder\StorePurchaseOrderRequest;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Queries\PurchaseOrders\PurchaseOrderQuery;
use App\Services\OutletAccessService;
use App\Services\PurchaseOrderService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PurchaseOrderController extends Controller
{
    public function __construct(
        protected readonly PurchaseOrderService $purchaseOrderService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly PurchaseOrderQuery $purchaseOrderQuery
    ) {}

    public function index(Request $request)
    {
        $filters = [
            'status' => $request->input('status'),
            'supplier' => $request->input('supplier'),
            'search' => $request->input('search'),
        ];

        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $query = PurchaseOrder::with([
            'supplier:id,name',
            'items',
            'creator:id,name',
        ])->where(function ($query) use ($warehouseIds) {
            $query->whereIn('warehouse_id', $warehouseIds)->orWhereNull('warehouse_id');
        })->withCount('items as items_count')
            ->orderByDesc('created_at');

        $query->withStatus($filters['status'])
            ->when($filters['supplier'], fn ($q, $s) => $q->where('supplier_id', $s))
            ->when($filters['search'], fn ($q, $s) => $q->where('document_number', 'like', "%{$s}%"));

        $orders = $query->paginate($this->perPage())->withQueryString();
        $suppliers = Supplier::orderBy('name')->get(['id', 'name']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PurchaseOrders/Index'), [
            'orders' => $orders,
            'filters' => $filters,
            'suppliers' => $suppliers,
        ]);
    }

    public function create()
    {
        $suppliers = Supplier::orderBy('name')->get(['id', 'name']);
        $products = Product::orderBy('title')->get(['id', 'title', 'sku', 'buy_price', 'stock']);
        $warehouses = $this->outletAccessService->warehousesFor(request()->user());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PurchaseOrders/Create'), [
            'suppliers' => $suppliers,
            'products' => $products,
            'warehouses' => $warehouses,
        ]);
    }

    public function store(StorePurchaseOrderRequest $request)
    {
        $data = $request->validated();

        $order = $this->purchaseOrderService->createOrder($data, $data['items'], $request->user()->id);

        return redirect()
            ->route('purchase-orders.show', $order)
            ->with('success', 'Purchase order berhasil dibuat.');
    }

    public function show(Request $request, PurchaseOrder $purchaseOrder)
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);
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

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/PurchaseOrders/Show'), [
            'order' => $purchaseOrder,
        ]);
    }

    public function placeOrder(Request $request, PurchaseOrder $purchaseOrder)
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);
        if ($purchaseOrder->status !== DocumentStatus::Draft) {
            return back()->with('error', 'Hanya PO dengan status draft yang bisa dipesan.');
        }

        $this->purchaseOrderService->placeOrder($purchaseOrder);

        return redirect()
            ->route('purchase-orders.show', $purchaseOrder)
            ->with('success', 'Purchase order berhasil dipesan.');
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder)
    {
        $this->purchaseOrderQuery->ensureOrderAccess($request->user(), $purchaseOrder);
        if (! in_array($purchaseOrder->status, [DocumentStatus::Draft, DocumentStatus::Ordered, DocumentStatus::PartialReceived], true)) {
            return back()->with('error', 'PO tidak dapat dibatalkan.');
        }

        $this->purchaseOrderService->cancelOrder($purchaseOrder);

        return redirect()
            ->route('purchase-orders.index')
            ->with('success', 'Purchase order dibatalkan.');
    }
}
