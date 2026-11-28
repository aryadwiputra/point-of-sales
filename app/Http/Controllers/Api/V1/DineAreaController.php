<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\DineArea\SaveDineAreaRequest;
use App\Http\Traits\ApiResponder;
use App\Models\DineArea;
use App\Queries\Dine\DineAreaQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DineAreaController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly DineAreaQuery $dineAreaQuery,
    ) {}

    /**
     * GET /api/v1/dine-areas
     */
    public function listAreas(Request $request): JsonResponse
    {
        return $this->ok(['areas' => $this->dineAreaQuery->listForRequest($request)]);
    }

    /**
     * GET /api/v1/dine-areas/{dineArea}
     */
    public function showArea(Request $request, DineArea $dineArea): JsonResponse
    {
        abort_unless($this->dineAreaQuery->owns($request->user(), $dineArea), 404);

        return $this->ok($dineArea->load('tables'));
    }

    /**
     * POST /api/v1/dine-areas
     */
    public function storeArea(SaveDineAreaRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $validated['outlet_id'] = $this->dineAreaQuery->activeOutlet($request)?->id;
        $area = DineArea::create($validated);

        return $this->created($area);
    }

    /**
     * PATCH /api/v1/dine-areas/{dineArea}
     */
    public function updateArea(SaveDineAreaRequest $request, DineArea $dineArea): JsonResponse
    {
        $validated = $request->validated();

        $dineArea->update($validated);

        return $this->ok($dineArea->fresh('tables'));
    }

    /**
     * DELETE /api/v1/dine-areas/{dineArea}
     */
    public function destroyArea(Request $request, DineArea $dineArea): JsonResponse
    {
        abort_unless($this->dineAreaQuery->owns($request->user(), $dineArea), 404);

        if ($dineArea->tables()->exists()) {
            return $this->error('Area memiliki meja. Hapus atau pindahkan meja terlebih dahulu.', 422);
        }

        $dineArea->delete();

        return $this->noContent();
    }
}
