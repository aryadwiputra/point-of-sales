<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Unit\StoreUnitRequest;
use App\Http\Requests\Unit\UpdateUnitRequest;
use App\Models\Unit;
use App\Services\AuditLogService;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class UnitController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    private function auditPayload(Unit $unit): array
    {
        return $this->auditLogService->only($unit->toArray(), ['code', 'name', 'symbol']);
    }

    public function index()
    {
        $units = Unit::withCount('products')->orderBy('code')->get();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Units'), [
            'units' => $units,
        ]);
    }

    public function store(StoreUnitRequest $request)
    {
        $validated = $request->validated();

        $unit = Unit::create($validated);

        $this->auditLogService->log(
            event: 'unit.created',
            module: 'units',
            auditable: $unit,
            description: 'Satuan baru dibuat.',
            after: $this->auditPayload($unit->fresh()),
        );

        return back()->with('success', 'Satuan berhasil ditambahkan.');
    }

    public function update(UpdateUnitRequest $request, Unit $unit)
    {
        $before = $this->auditPayload($unit);

        $validated = $request->validated();

        $unit->update($validated);

        $this->auditLogService->log(
            event: 'unit.updated',
            module: 'units',
            auditable: $unit,
            description: 'Satuan diperbarui.',
            before: $before,
            after: $this->auditPayload($unit->fresh()),
        );

        return back()->with('success', 'Satuan berhasil diperbarui.');
    }

    public function destroy(Unit $unit)
    {
        if ($unit->products()->exists()) {
            return back()->with('error', 'Satuan masih dipakai produk. Lepaskan dari produk terlebih dahulu.');
        }

        $before = $this->auditPayload($unit);

        $unit->delete();

        $this->auditLogService->log(
            event: 'unit.deleted',
            module: 'units',
            auditable: $unit,
            description: 'Satuan dihapus.',
            before: $before,
        );

        return back()->with('success', 'Satuan berhasil dihapus.');
    }
}
