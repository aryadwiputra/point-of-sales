<?php

namespace App\Http\Controllers\Apps\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Region\DistrictsRequest;
use App\Http\Requests\Region\RegenciesRequest;
use App\Http\Requests\Region\VillagesRequest;
use App\Queries\Transactions\TransactionIndexQuery;
use Illuminate\Http\JsonResponse;
use Laravolt\Indonesia\Models\City;
use Laravolt\Indonesia\Models\District;
use Laravolt\Indonesia\Models\Village;

class RegionController extends Controller
{
    /**
     * The full flattened region tree, fetched once by the POS to seed the
     * offline cache (Phase B). Same `{ code, name, level, parent_code }`
     * shape the frontend cascades on.
     */
    public function all(TransactionIndexQuery $query): JsonResponse
    {
        return response()->json($query->allRegions());
    }

    /**
     * Lightweight province list for the POS customer modal (Phase B fallback
     * when the offline region cache is empty).
     */
    public function provinces(): JsonResponse
    {
        return response()->json(
            Laravolt\Indonesia\Models\Province::query()
                ->select('code', 'name')
                ->orderBy('name')
                ->get()
        );
    }

    public function regencies(RegenciesRequest $request)
    {
        $validated = $request->validated();

        return City::where('province_code', $validated['province_id'])
            ->select('code', 'name')
            ->orderBy('name')
            ->get();
    }

    public function districts(DistrictsRequest $request)
    {
        $validated = $request->validated();

        return District::where('city_code', $validated['regency_id'])
            ->select('code', 'name')
            ->orderBy('name')
            ->get();
    }

    public function villages(VillagesRequest $request)
    {
        $validated = $request->validated();

        return Village::where('district_code', $validated['district_id'])
            ->select('code', 'name')
            ->orderBy('name')
            ->get();
    }
}
