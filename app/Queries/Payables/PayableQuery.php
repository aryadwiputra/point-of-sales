<?php

namespace App\Queries\Payables;

use App\Enums\PayableStatus;
use App\Models\Outlet;
use App\Models\Payable;
use App\Models\Supplier;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;

class PayableQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $query = $this->scopeQuery(Payable::with('supplier:id,name'), $warehouseIds)
            ->withSum('payments as total_paid', 'amount')
            ->orderByDesc('created_at');

        $query->when($filters['status'], function ($q, $status) {
            $q->where('status', $status);
        })->when($filters['supplier'], function ($q, $supplier) {
            $q->where('supplier_id', $supplier);
        })->when($filters['invoice'], function ($q, $invoice) {
            $q->where('document_number', 'like', '%'.$invoice.'%');
        })->when($filters['due_from'], function ($q, $date) {
            $q->whereDate('due_date', '>=', $date);
        })->when($filters['due_to'], function ($q, $date) {
            $q->whereDate('due_date', '<=', $date);
        });

        $payables = $query->paginate($perPage)->withQueryString();
        $payables->getCollection()->transform(function ($item) {
            if ($item->status !== PayableStatus::Paid && $item->due_date && now()->gt($item->due_date)) {
                $item->status = 'overdue';
            }

            return $item;
        });

        return $payables;
    }

    public function statement(User $user, int $supplierId): array
    {
        $supplier = Supplier::findOrFail($supplierId);
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');

        $payables = $this->scopeQuery(Payable::where('supplier_id', $supplier->id), $warehouseIds)
            ->withSum('payments as total_paid', 'amount')
            ->orderBy('due_date')
            ->get();

        $payables->transform(function ($item) {
            if ($item->status !== PayableStatus::Paid && $item->due_date && now()->gt($item->due_date)) {
                $item->status = 'overdue';
            }
            $daysOverdue = $item->status === PayableStatus::Overdue && $item->due_date
                ? now()->diffInDays($item->due_date, true)
                : 0;

            $item->aging_bucket = match (true) {
                $item->status === PayableStatus::Paid => 'paid',
                $daysOverdue <= 0 => 'current',
                $daysOverdue <= 30 => '0-30',
                $daysOverdue <= 60 => '31-60',
                $daysOverdue <= 90 => '61-90',
                default => '90+',
            };

            return $item;
        });

        $agingSummary = $payables->groupBy('aging_bucket')->map(function ($group, $bucket) {
            return [
                'bucket' => $bucket,
                'count' => $group->count(),
                'total' => $group->sum('total'),
                'paid' => $group->sum('total_paid'),
                'remaining' => $group->sum(fn ($p) => max(0, $p->total - $p->total_paid)),
            ];
        })->values();

        return [
            'supplier' => $supplier,
            'payables' => $payables,
            'aging_summary' => $agingSummary,
            'total_outstanding' => $payables->where('status', '!=', PayableStatus::Paid)->sum(fn ($p) => max(0, $p->total - $p->total_paid)),
        ];
    }

    public function scopeQuery($query, Collection $warehouseIds)
    {
        return $query->where(function ($builder) use ($warehouseIds) {
            $builder->whereHas('purchaseOrder', fn ($purchaseOrder) => $purchaseOrder->whereIn('warehouse_id', $warehouseIds));

            if ($warehouseIds->isEmpty()) {
                $builder->whereRaw('1 = 0');
            } elseif (Outlet::active()->count() <= 1) {
                $builder->orWhereDoesntHave('purchaseOrder');
            }
        });
    }

    public function ensureAccess(User $user, Payable $payable): void
    {
        abort_unless(Gate::forUser($user)->allows('view', $payable), 404);
    }
}
