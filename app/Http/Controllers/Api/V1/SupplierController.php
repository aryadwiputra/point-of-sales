<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supplier\Api\StoreSupplierRequest;
use App\Http\Requests\Supplier\Api\UpdateSupplierRequest;
use App\Http\Resources\SupplierResource;
use App\Http\Traits\ApiResponder;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    use ApiResponder;

    /**
     * GET /api/v1/suppliers
     */
    public function index(Request $request): JsonResponse
    {
        $suppliers = Supplier::query()
            ->when($request->string('search')->toString(), function ($q, $s) {
                $q->where(function ($sub) use ($s) {
                    $sub->where('name', 'like', "%{$s}%")
                        ->orWhere('phone', 'like', "%{$s}%");
                });
            })
            ->orderBy('name')
            ->paginate($this->perPage());

        return $this->paginated($suppliers, SupplierResource::collection($suppliers));
    }

    /**
     * POST /api/v1/suppliers
     */
    public function store(StoreSupplierRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $supplier = Supplier::create([
            ...$validated,
            'phone' => $validated['phone'] ?? '',
            'email' => $validated['email'] ?? '',
            'address' => $validated['address'] ?? '',
        ]);

        return $this->created(new SupplierResource($supplier), 'Supplier berhasil dibuat');
    }

    /**
     * GET /api/v1/suppliers/{supplier}
     */
    public function show(Request $request, Supplier $supplier): JsonResponse
    {
        return $this->ok(new SupplierResource($supplier));
    }

    /**
     * PUT/PATCH /api/v1/suppliers/{supplier}
     */
    public function update(UpdateSupplierRequest $request, Supplier $supplier): JsonResponse
    {
        $validated = $request->validated();

        $supplier->update($validated);

        return $this->ok(new SupplierResource($supplier), 'Supplier berhasil diperbarui');
    }

    /**
     * DELETE /api/v1/suppliers/{supplier}
     */
    public function destroy(Request $request, Supplier $supplier): JsonResponse
    {
        $supplier->delete();

        return $this->noContent();
    }
}
