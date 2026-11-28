<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Unit\StoreUnitRequest;
use App\Http\Requests\Unit\UpdateUnitRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class UnitController extends Controller
{
    use ApiResponder;

    /**
     * GET /api/v1/units
     */
    public function listUnits(): JsonResponse
    {
        return $this->ok(Unit::withCount('products')->orderBy('code')->get());
    }

    /**
     * POST /api/v1/units
     */
    public function storeUnit(StoreUnitRequest $request): JsonResponse
    {
        $validated = $request->validated();

        return $this->created(Unit::create($validated));
    }

    /**
     * PUT /api/v1/units/{unit}
     */
    public function updateUnit(UpdateUnitRequest $request, Unit $unit): JsonResponse
    {
        $validated = $request->validated();

        $unit->update($validated);

        return $this->ok($unit->fresh());
    }

    /**
     * DELETE /api/v1/units/{unit}
     */
    public function destroyUnit(Unit $unit): JsonResponse
    {
        if ($unit->products()->exists()) {
            throw ValidationException::withMessages([
                'unit' => 'Satuan masih dipakai produk. Lepaskan dari produk terlebih dahulu.',
            ]);
        }

        $unit->delete();

        return $this->noContent();
    }
}
