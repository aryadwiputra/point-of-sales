<?php

namespace App\Queries\CashierShifts;

use App\Models\CashierShift;
use App\Models\Outlet;
use App\Models\ShiftCashMovement;
use App\Models\User;
use App\Services\CashierShiftService;
use App\Services\OutletAccessService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class CashierShiftQuery
{
    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $query = CashierShift::query()
            ->with(['user:id,name', 'openedBy:id,name', 'closedBy:id,name', 'warehouse:id,code,name'])
            ->when($filters['cashier_id'], fn (Builder $builder, $cashierId) => $builder->where('user_id', $cashierId))
            ->when($filters['status'], fn (Builder $builder, $status) => $builder->where('status', $status))
            ->when($filters['opened_from'], fn (Builder $builder, $date) => $builder->whereDate('opened_at', '>=', $date))
            ->when($filters['opened_to'], fn (Builder $builder, $date) => $builder->whereDate('opened_at', '<=', $date))
            ->latest('opened_at');

        $query = $this->cashierShiftService->visibleToUser($query, $user);

        return $query->paginate($perPage)
            ->withQueryString()
            ->through(fn (CashierShift $shift) => $this->transform($shift));
    }

    public function visibleCashiers(User $user)
    {
        if ($user->isSuperAdmin()) {
            return User::query()->orderBy('name')->get(['id', 'name']);
        }

        if (! $user->can('cashier-shifts-force-close')) {
            return collect([$user->only(['id', 'name'])]);
        }

        if (Outlet::active()->count() <= 1) {
            return User::query()->orderBy('name')->get(['id', 'name']);
        }

        $outletIds = $this->outletAccessService->accessibleOutlets($user)->pluck('id')->all();

        return User::query()
            ->where(function (Builder $query) use ($user, $outletIds) {
                $query->whereKey($user->id);
                if ($outletIds !== []) {
                    $query->orWhereHas('outlets', fn (Builder $outlets) => $outlets->whereIn('outlets.id', $outletIds));
                }
            })
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    public function resolveVisible(User $user, CashierShift $cashierShift): CashierShift
    {
        $cashierShift = CashierShift::query()
            ->with(['user:id,name', 'openedBy:id,name', 'closedBy:id,name', 'warehouse:id,code,name'])
            ->whereKey($cashierShift->id)
            ->firstOrFail();

        abort_unless(Gate::forUser($user)->allows('view', $cashierShift), 404);

        return $cashierShift;
    }

    public function transform(CashierShift $shift): array
    {
        $summary = $this->cashierShiftService->calculateSummary($shift);

        return [
            'id' => $shift->id,
            'status' => $shift->status?->value,
            'opened_at' => optional($shift->opened_at)?->toISOString(),
            'closed_at' => optional($shift->closed_at)?->toISOString(),
            'opening_cash' => (int) $shift->opening_cash,
            'expected_cash' => $shift->isOpen() ? $summary['expected_cash'] : (int) $shift->expected_cash,
            'actual_cash' => $shift->actual_cash !== null ? (int) $shift->actual_cash : null,
            'cash_difference' => $shift->isOpen()
                ? null
                : ($shift->cash_difference !== null ? (int) $shift->cash_difference : null),
            'cash_sales_total' => $shift->isOpen() ? $summary['cash_sales_total'] : (int) $shift->cash_sales_total,
            'non_cash_sales_total' => $shift->isOpen() ? $summary['non_cash_sales_total'] : (int) $shift->non_cash_sales_total,
            'cash_refund_total' => $shift->isOpen() ? $summary['cash_refund_total'] : (int) $shift->cash_refund_total,
            'non_cash_refund_total' => $shift->isOpen() ? $summary['non_cash_refund_total'] : (int) $shift->non_cash_refund_total,
            'cash_in_total' => $shift->isOpen() ? $summary['cash_in_total'] : ($summary['cash_in_total'] ?: 0),
            'cash_out_total' => $shift->isOpen() ? $summary['cash_out_total'] : ($summary['cash_out_total'] ?: 0),
            'cash_movements' => $shift->cashMovements()
                ->with('user:id,name')
                ->latest()
                ->get()
                ->map(fn (ShiftCashMovement $movement) => [
                    'id' => $movement->id,
                    'type' => $movement->type,
                    'amount' => (int) $movement->amount,
                    'note' => $movement->note,
                    'user' => $movement->user?->name,
                    'created_at' => optional($movement->created_at)?->toISOString(),
                ])
                ->values()
                ->all(),
            'transactions_count' => $shift->isOpen() ? $summary['transactions_count'] : (int) $shift->transactions_count,
            'sales_returns_count' => $shift->isOpen() ? $summary['sales_returns_count'] : (int) $shift->sales_returns_count,
            'notes' => $shift->notes,
            'close_notes' => $shift->close_notes,
            'warehouse' => $shift->warehouse ? [
                'id' => $shift->warehouse->id,
                'code' => $shift->warehouse->code,
                'name' => $shift->warehouse->name,
            ] : null,
            'user' => $shift->user ? [
                'id' => $shift->user->id,
                'name' => $shift->user->name,
            ] : null,
            'opened_by' => $shift->openedBy ? [
                'id' => $shift->openedBy->id,
                'name' => $shift->openedBy->name,
            ] : null,
            'closed_by' => $shift->closedBy ? [
                'id' => $shift->closedBy->id,
                'name' => $shift->closedBy->name,
            ] : null,
        ];
    }

    public function auditPayload(CashierShift $shift): array
    {
        return [
            'status' => $shift->status?->value,
            'opening_cash' => (int) $shift->opening_cash,
            'expected_cash' => (int) ($shift->expected_cash ?? $shift->opening_cash),
            'actual_cash' => $shift->actual_cash !== null ? (int) $shift->actual_cash : null,
            'cash_difference' => $shift->cash_difference !== null ? (int) $shift->cash_difference : null,
            'transactions_count' => (int) ($shift->transactions_count ?? 0),
            'sales_returns_count' => (int) ($shift->sales_returns_count ?? 0),
        ];
    }
}
