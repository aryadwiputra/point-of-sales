<?php

namespace App\Queries\Receivables;

use App\Enums\PaymentStatus;
use App\Models\Receivable;
use App\Models\User;
use App\Services\OutletAccessService;
use App\Services\ReceivableService;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class ReceivableQuery
{
    public function __construct(
        private readonly ReceivableService $receivableService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $query = $this->receivableService->scopeQuery(Receivable::with('customer:id,name'), $warehouseIds)
            ->withSum(['payments as total_paid' => fn ($q) => $q->applied()], 'amount')
            ->orderByDesc('created_at');

        $query->when($filters['status'], function ($q, $status) {
            $q->where('status', $status);
        })->when($filters['customer'], function ($q, $customer) {
            $q->where('customer_id', $customer);
        })->when($filters['invoice'], function ($q, $invoice) {
            $q->where('invoice', 'like', '%'.$invoice.'%');
        })->when($filters['due_from'], function ($q, $date) {
            $q->whereDate('due_date', '>=', $date);
        })->when($filters['due_to'], function ($q, $date) {
            $q->whereDate('due_date', '<=', $date);
        });

        $receivables = $query->paginate($perPage)->withQueryString();
        $receivables->getCollection()->transform(function ($item) {
            if ($item->status !== PaymentStatus::Paid && $item->due_date && now()->gt($item->due_date)) {
                $item->status = PaymentStatus::Overdue->value;
            }

            return $item;
        });

        return $receivables;
    }

    public function ensureAccess(User $user, Receivable $receivable): void
    {
        abort_unless(Gate::forUser($user)->allows('view', $receivable), 404);
    }
}
