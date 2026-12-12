<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\DineArea\SaveDineAreaRequest;
use App\Models\DineArea;
use App\Queries\Dine\DineAreaQuery;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class DineAreaController extends Controller
{
    public function __construct(protected readonly DineAreaQuery $dineAreaQuery) {}

    public function index()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/DineIn/Areas/Index'), [
            'areas' => $this->dineAreaQuery->listForRequest(request()),
        ]);
    }

    public function store(SaveDineAreaRequest $request)
    {
        $validated = $request->validated();

        $validated['outlet_id'] = $this->dineAreaQuery->activeOutlet($request)?->id;
        DineArea::create($validated);

        return back()->with('success', 'Area berhasil ditambahkan.');
    }

    public function update(SaveDineAreaRequest $request, DineArea $dineArea)
    {
        $validated = $request->validated();

        $dineArea->update($validated);

        return back()->with('success', 'Area berhasil diperbarui.');
    }

    public function destroy(DineArea $dineArea)
    {
        abort_unless($this->dineAreaQuery->owns(request()->user(), $dineArea), 404);
        if ($dineArea->tables()->exists()) {
            return back()->with('error', 'Area memiliki meja. Hapus atau pindahkan meja terlebih dahulu.');
        }

        $dineArea->delete();

        return back()->with('success', 'Area berhasil dihapus.');
    }
}
