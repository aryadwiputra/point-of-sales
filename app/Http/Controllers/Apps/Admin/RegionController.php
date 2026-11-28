<?php

namespace App\Http\Controllers\Apps\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Region\DistrictsRequest;
use App\Http\Requests\Region\RegenciesRequest;
use App\Http\Requests\Region\VillagesRequest;
use Laravolt\Indonesia\Models\City;
use Laravolt\Indonesia\Models\District;
use Laravolt\Indonesia\Models\Village;

class RegionController extends Controller
{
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
