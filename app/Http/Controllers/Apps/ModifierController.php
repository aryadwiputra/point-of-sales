<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Modifier\ModifierGroupRequest;
use App\Http\Requests\Modifier\ModifierOptionRequest;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Services\AuditLogService;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class ModifierController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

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
        $group = ModifierGroup::create($this->groupPayload($request));

        $this->auditLogService->log(
            event: 'modifier_group.created',
            module: 'modifier_groups',
            auditable: $group,
            description: 'Grup modifier baru dibuat.',
            after: $this->groupAuditPayload($group->fresh()),
        );

        return back()->with('success', 'Grup modifier berhasil ditambahkan.');
    }

    public function updateGroup(ModifierGroupRequest $request, ModifierGroup $modifierGroup)
    {
        $before = $this->groupAuditPayload($modifierGroup);

        $modifierGroup->update($this->groupPayload($request));

        $this->auditLogService->log(
            event: 'modifier_group.updated',
            module: 'modifier_groups',
            auditable: $modifierGroup,
            description: 'Grup modifier diperbarui.',
            before: $before,
            after: $this->groupAuditPayload($modifierGroup->fresh()),
        );

        return back()->with('success', 'Grup modifier berhasil diperbarui.');
    }

    public function destroyGroup(ModifierGroup $modifierGroup)
    {
        $before = $this->groupAuditPayload($modifierGroup);

        $modifierGroup->delete();

        $this->auditLogService->log(
            event: 'modifier_group.deleted',
            module: 'modifier_groups',
            auditable: $modifierGroup,
            description: 'Grup modifier dihapus.',
            before: $before,
        );

        return back()->with('success', 'Grup modifier berhasil dihapus.');
    }

    public function storeOption(ModifierOptionRequest $request)
    {
        $option = Modifier::create($this->optionPayload($request));

        $this->auditLogService->log(
            event: 'modifier_option.created',
            module: 'modifier_options',
            auditable: $option,
            description: 'Opsi modifier baru dibuat.',
            after: $this->optionAuditPayload($option->fresh()),
        );

        return back()->with('success', 'Opsi modifier berhasil ditambahkan.');
    }

    public function updateOption(ModifierOptionRequest $request, Modifier $modifier)
    {
        $before = $this->optionAuditPayload($modifier);

        $modifier->update($this->optionPayload($request));

        $this->auditLogService->log(
            event: 'modifier_option.updated',
            module: 'modifier_options',
            auditable: $modifier,
            description: 'Opsi modifier diperbarui.',
            before: $before,
            after: $this->optionAuditPayload($modifier->fresh()),
        );

        return back()->with('success', 'Opsi modifier berhasil diperbarui.');
    }

    public function destroyOption(Modifier $modifier)
    {
        $before = $this->optionAuditPayload($modifier);

        $modifier->delete();

        $this->auditLogService->log(
            event: 'modifier_option.deleted',
            module: 'modifier_options',
            auditable: $modifier,
            description: 'Opsi modifier dihapus.',
            before: $before,
        );

        return back()->with('success', 'Opsi modifier berhasil dihapus.');
    }

    private function groupAuditPayload(ModifierGroup $group): array
    {
        return $this->auditLogService->only($group->toArray(), [
            'name', 'selection_type', 'min_select', 'max_select', 'sort_order', 'is_active',
        ]);
    }

    private function optionAuditPayload(Modifier $option): array
    {
        return $this->auditLogService->only($option->toArray(), [
            'name', 'price_delta', 'cost', 'is_default', 'is_active', 'sort_order',
        ]);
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
