<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\DineTable\SaveDineTableRequest;
use App\Http\Traits\ApiResponder;
use App\Models\DiningTable;
use App\Queries\Dine\DineTableQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class DineTableController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly DineTableQuery $dineTableQuery,
    ) {}

    /**
     * GET /api/v1/dine-tables
     */
    public function listTables(Request $request): JsonResponse
    {
        return $this->ok($this->dineTableQuery->listForRequest($request));
    }

    /**
     * POST /api/v1/dine-tables
     */
    public function storeTable(SaveDineTableRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $validated['token'] = (string) Str::uuid();
        $this->dineTableQuery->validateAreaAccess($validated['dine_area_id'] ?? null, $request);

        $table = DiningTable::create($validated);

        return $this->created($table);
    }

    /**
     * PATCH /api/v1/dine-tables/{dineTable}
     */
    public function updateTable(SaveDineTableRequest $request, DiningTable $dineTable): JsonResponse
    {
        $validated = $request->validated();
        $this->dineTableQuery->validateAreaAccess($validated['dine_area_id'] ?? null, $request);

        $dineTable->update($validated);

        return $this->ok($dineTable->fresh('area'));
    }

    /**
     * DELETE /api/v1/dine-tables/{dineTable}
     */
    public function destroyTable(Request $request, DiningTable $dineTable): JsonResponse
    {
        abort_unless($this->dineTableQuery->ownsTable($request->user(), $dineTable), 404);

        if ($dineTable->sessions()->exists()) {
            return response()->json(['message' => 'Meja memiliki riwayat sesi dan tidak dapat dihapus.'], 422);
        }

        $dineTable->delete();

        return $this->noContent();
    }

    /**
     * GET /api/v1/dine-tables/{dineTable}/qr
     */
    public function qrImage(Request $request, DiningTable $dineTable)
    {
        abort_unless($this->dineTableQuery->ownsTable($request->user(), $dineTable), 404);
        $url = config('app.url').'/dine/'.$dineTable->token;

        $png = QrCode::format('png')
            ->size(300)
            ->margin(2)
            ->generate($url);

        return response($png, 200, [
            'Content-Type' => 'image/png',
            'Content-Disposition' => 'inline; filename="qr-'.$dineTable->id.'.png"',
        ]);
    }
}
