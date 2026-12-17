<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supplier\SupplierRequest;
use App\Models\Supplier;
use App\Services\AuditLogService;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class SupplierController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    private function auditPayload(Supplier $supplier): array
    {
        return $this->auditLogService->only($supplier->toArray(), ['name', 'phone', 'email', 'address']);
    }

    public function index()
    {
        $suppliers = Supplier::orderBy('name')->get();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Suppliers/Index'), [
            'suppliers' => $suppliers,
        ]);
    }

    public function store(SupplierRequest $request)
    {
        $data = $request->validated();

        $supplier = Supplier::create($data);

        $this->auditLogService->log(
            event: 'supplier.created',
            module: 'suppliers',
            auditable: $supplier,
            description: 'Supplier baru dibuat.',
            after: $this->auditPayload($supplier->fresh()),
        );

        return back()->with('success', 'Supplier berhasil ditambahkan.');
    }

    public function update(SupplierRequest $request, Supplier $supplier)
    {
        $before = $this->auditPayload($supplier);

        $data = $request->validated();

        $supplier->update($data);

        $this->auditLogService->log(
            event: 'supplier.updated',
            module: 'suppliers',
            auditable: $supplier,
            description: 'Data supplier diperbarui.',
            before: $before,
            after: $this->auditPayload($supplier->fresh()),
        );

        return back()->with('success', 'Supplier berhasil diperbarui.');
    }

    public function destroy(Supplier $supplier)
    {
        if ($supplier->payables()->exists()) {
            return back()->with('error', 'Supplier memiliki hutang, tidak dapat dihapus.');
        }

        $before = $this->auditPayload($supplier);

        $supplier->delete();

        $this->auditLogService->log(
            event: 'supplier.deleted',
            module: 'suppliers',
            auditable: $supplier,
            description: 'Supplier dihapus.',
            before: $before,
        );

        return back()->with('success', 'Supplier dihapus.');
    }
}
