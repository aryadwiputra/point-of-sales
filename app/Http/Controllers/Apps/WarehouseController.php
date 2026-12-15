<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Warehouse\StoreWarehouseRequest;
use App\Http\Requests\Warehouse\UpdateWarehouseRequest;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Warehouse;
use App\Services\OutletAccessService;
use Illuminate\Http\RedirectResponse;

class WarehouseController extends Controller
{
    public function __construct(private readonly OutletAccessService $outletAccessService) {}

    public function index(): RedirectResponse
    {
        return redirect()->route('settings.outlets.index');
    }

    public function store(StoreWarehouseRequest $request)
    {
        $validated = $request->validated();

        $outlet = $request->user()->isSuperAdmin()
            ? (Outlet::find($validated['outlet_id'] ?? null) ?? $this->outletAccessService->activeOutlet($request))
            : $this->outletAccessService->activeOutlet($request);

        if (! $outlet) {
            return back()->withErrors(['outlet_id' => 'Outlet tidak ditemukan.']);
        }

        abort_unless($request->user()->isSuperAdmin() || $request->user()->outlets()->whereKey($outlet->id)->exists(), 403);
        $validated['outlet_id'] = $outlet->id;

        $warehouse = Warehouse::create($validated);

        // Sync all existing products to this warehouse with 0 stock
        $productIds = Product::pluck('id');
        $warehouse->products()->syncWithPivotValues(
            $productIds,
            ['stock' => 0]
        );

        return back()->with('success', 'Gudang berhasil ditambahkan.');
    }

    public function update(UpdateWarehouseRequest $request, Warehouse $warehouse)
    {
        abort_unless($this->outletAccessService->canUseWarehouse($request->user(), $warehouse), 404);
        $validated = $request->validated();

        if ($warehouse->type === 'main' && ($validated['type'] ?? $warehouse->type) !== 'main') {
            return back()->with('error', 'Tipe gudang utama tidak dapat diubah.');
        }

        if (array_key_exists('is_active', $validated)
            && ! $validated['is_active']
            && $this->outletAccessService->hasOpenShift($warehouse)) {
            return back()->with('error', 'Tutup shift aktif sebelum menonaktifkan gudang.');
        }

        $warehouse->update($validated);

        return back()->with('success', 'Gudang berhasil diperbarui.');
    }

    public function destroy(Warehouse $warehouse)
    {
        abort_unless($this->outletAccessService->canUseWarehouse(request()->user(), $warehouse), 404);
        if ($warehouse->type === 'main') {
            return back()->with('error', 'Gudang utama tidak bisa dihapus.');
        }

        $totalStock = $warehouse->products()->sum('product_warehouse.stock');
        if ($totalStock > 0) {
            return back()->with('error', 'Gudang masih memiliki stok. Pindahkan stok terlebih dahulu.');
        }

        if ($this->outletAccessService->hasWarehouseHistory($warehouse)) {
            return back()->with('error', 'Gudang yang memiliki histori operasional tidak bisa dihapus. Nonaktifkan gudang sebagai gantinya.');
        }

        $warehouse->delete();

        return back()->with('success', 'Gudang berhasil dihapus.');
    }
}
