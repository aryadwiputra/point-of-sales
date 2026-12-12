<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\StockTransfer\StoreStockTransferRequest;
use App\Models\Product;
use App\Models\StockTransfer;
use App\Services\OutletAccessService;
use App\Services\StockTransferService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockTransferController extends Controller
{
    public function __construct(
        protected readonly StockTransferService $stockTransferService,
        protected readonly OutletAccessService $outletAccessService
    ) {}

    public function index(): Response
    {
        $warehouses = $this->outletAccessService->warehousesFor(request()->user());
        $warehouseIds = $warehouses->pluck('id');
        $transfers = StockTransfer::with([
            'sourceWarehouse:id,code,name',
            'destinationWarehouse:id,code,name',
            'creator:id,name',
        ])->where(function ($query) use ($warehouseIds) {
            $query->whereIn('source_warehouse_id', $warehouseIds)
                ->orWhereIn('destination_warehouse_id', $warehouseIds);
        })->withCount('items')
            ->latest()
            ->paginate($this->perPage())
            ->withQueryString();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockTransfers/Index'), [
            'transfers' => $transfers,
        ]);
    }

    public function create(): Response
    {
        $warehouses = $this->outletAccessService->warehousesFor(request()->user());
        $products = Product::orderBy('title')->get(['id', 'title', 'sku', 'stock']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockTransfers/Create'), [
            'warehouses' => $warehouses,
            'products' => $products,
        ]);
    }

    public function store(StoreStockTransferRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $transfer = $this->stockTransferService->createDraft($data, $data['items'], $request->user()->id);

        return redirect()
            ->route('stock-transfers.show', $transfer)
            ->with('success', 'Transfer stok berhasil dibuat.');
    }

    public function show(Request $request, StockTransfer $stockTransfer): Response
    {
        abort_unless(
            $this->outletAccessService->canUseWarehouse($request->user(), $stockTransfer->sourceWarehouse)
            && $this->outletAccessService->canUseWarehouse($request->user(), $stockTransfer->destinationWarehouse),
            404
        );
        $stockTransfer->load([
            'sourceWarehouse:id,code,name',
            'destinationWarehouse:id,code,name',
            'items.product:id,title,sku',
            'creator:id,name',
        ]);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/StockTransfers/Show'), [
            'transfer' => $stockTransfer,
        ]);
    }

    public function send(Request $request, StockTransfer $stockTransfer): RedirectResponse
    {
        $this->stockTransferService->send($stockTransfer, $request->user()->id);

        return back()->with('success', 'Transfer stok berhasil dikirim.');
    }

    public function receive(Request $request, StockTransfer $stockTransfer): RedirectResponse
    {
        $this->stockTransferService->receive($stockTransfer, $request->user()->id);

        return back()->with('success', 'Transfer stok berhasil diterima.');
    }

    public function cancel(Request $request, StockTransfer $stockTransfer): RedirectResponse
    {
        $this->stockTransferService->cancel($stockTransfer, $request->user()->id);

        return back()->with('success', 'Transfer stok dibatalkan.');
    }
}
