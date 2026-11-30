<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Outlets\CreateOutletAction;
use App\Data\Outlets\CreateOutletData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Outlet\StoreOutletRequest;
use App\Http\Requests\Outlet\UpdateOutletRequest;
use App\Models\Outlet;
use App\Queries\Outlets\OutletQuery;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class OutletController extends Controller
{
    public function __construct(
        protected readonly OutletQuery $outletQuery,
        protected readonly CreateOutletAction $createOutletAction,
    ) {}

    public function index(): Response
    {
        $outlets = $this->outletQuery->accessibleOutlets(request()->user());

        return Inertia::render('Dashboard/Settings/Outlets/Index', ['outlets' => $outlets]);
    }

    public function store(StoreOutletRequest $request): RedirectResponse
    {
        $this->createOutletAction->execute(
            CreateOutletData::fromArray($request->validated()),
            $request->user(),
        );

        return to_route('settings.outlets.index')->with('success', 'Outlet berhasil dibuat.');
    }

    public function update(UpdateOutletRequest $request, Outlet $outlet): RedirectResponse
    {
        $this->outletQuery->ensureAccess($request->user(), $outlet);
        $data = $request->validated();

        $isActive = (bool) ($data['is_active'] ?? $outlet->is_active);
        $isSalesEnabled = strtoupper($data['code']) === 'PUSAT'
            ? false
            : (bool) ($data['is_sales_enabled'] ?? $outlet->is_sales_enabled);

        if ((! $isActive || ! $isSalesEnabled) && $this->outletQuery->hasOpenShift($outlet)) {
            return back()->with('error', 'Tutup semua shift aktif sebelum menonaktifkan outlet atau penjualan.');
        }

        $outlet->update([
            'code' => strtoupper($data['code']),
            'name' => $data['name'],
            'address' => $data['address'] ?? null,
            'phone' => $data['phone'] ?? null,
            'email' => $data['email'] ?? null,
            'is_active' => $isActive,
            'is_sales_enabled' => $isSalesEnabled,
        ]);

        return back()->with('success', 'Outlet berhasil diperbarui.');
    }

    public function destroy(Outlet $outlet): RedirectResponse
    {
        $this->outletQuery->ensureAccess(request()->user(), $outlet);

        if ($outlet->code === 'PUSAT' || $this->outletQuery->hasOperationalHistory($outlet)) {
            return back()->with('error', 'Outlet yang sudah digunakan tidak dapat dihapus. Nonaktifkan outlet sebagai gantinya.');
        }

        $outlet->delete();

        return back()->with('success', 'Outlet berhasil dihapus.');
    }
}
