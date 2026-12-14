<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Modifier\ModifierGroupRequest;
use App\Http\Requests\Modifier\ModifierOptionRequest;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class ModifierController extends Controller
{
    public function index()
    {
        $groups = ModifierGroup::with(['modifiers' => fn ($query) => $query->orderBy('sort_order')->orderBy('name')])
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Modifiers/Index'), [
            'groups' => $groups,
        ]);
    }

    public function storeGroup(ModifierGroupRequest $request)
    {
        ModifierGroup::create($this->groupPayload($request));

        return back()->with('success', 'Grup modifier berhasil ditambahkan.');
    }

    public function updateGroup(ModifierGroupRequest $request, ModifierGroup $modifierGroup)
    {
        $modifierGroup->update($this->groupPayload($request));

        return back()->with('success', 'Grup modifier berhasil diperbarui.');
    }

    public function destroyGroup(ModifierGroup $modifierGroup)
    {
        $modifierGroup->delete();

        return back()->with('success', 'Grup modifier berhasil dihapus.');
    }

    public function storeOption(ModifierOptionRequest $request)
    {
        Modifier::create($this->optionPayload($request));

        return back()->with('success', 'Opsi modifier berhasil ditambahkan.');
    }

    public function updateOption(ModifierOptionRequest $request, Modifier $modifier)
    {
        $modifier->update($this->optionPayload($request));

        return back()->with('success', 'Opsi modifier berhasil diperbarui.');
    }

    public function destroyOption(Modifier $modifier)
    {
        $modifier->delete();

        return back()->with('success', 'Opsi modifier berhasil dihapus.');
    }

    private function groupPayload(ModifierGroupRequest $request): array
    {
        $validated = $request->validated();

        return [
            'name' => $validated['name'],
            'selection_type' => $validated['selection_type'],
            'min_select' => (int) ($validated['min_select'] ?? 0),
            'max_select' => $validated['selection_type'] === 'single'
                ? 1
                : (isset($validated['max_select']) ? (int) $validated['max_select'] : null),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active', true),
        ];
    }

    private function optionPayload(ModifierOptionRequest $request): array
    {
        $validated = $request->validated();

        return [
            'modifier_group_id' => (int) $validated['modifier_group_id'],
            'name' => $validated['name'],
            'price_delta' => (int) $validated['price_delta'],
            'cost' => (int) ($validated['cost'] ?? 0),
            'is_default' => $request->boolean('is_default'),
            'is_active' => $request->boolean('is_active', true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ];
    }
}
