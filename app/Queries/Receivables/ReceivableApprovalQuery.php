<?php

namespace App\Queries\Receivables;

use App\Actions\Receivables\PayReceivableAction;
use App\Enums\PaymentApprovalStatus;
use App\Models\Outlet;
use App\Models\ReceivablePayment;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\OutletAccessService;
use Illuminate\Support\Collection;

/**
 * Lists receivable payments awaiting approval, scoped to the actor's outlets, and responds to them.
 */
class ReceivableApprovalQuery
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
        private readonly PayReceivableAction $payReceivableAction,
    ) {}

    public function pendingFor(User $user): Collection
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $includeLegacy = Outlet::active()->count() <= 1;

        return ReceivablePayment::query()
            ->where('approval_status', PaymentApprovalStatus::Pending->value)
            ->whereHas('receivable', function ($query) use ($warehouseIds, $includeLegacy) {
                $query->where(function ($builder) use ($warehouseIds, $includeLegacy) {
                    if ($warehouseIds->isNotEmpty()) {
                        $builder->whereHas(
                            'transaction',
                            fn ($transaction) => $transaction->whereIn('warehouse_id', $warehouseIds)
                        );
                    }

                    if ($includeLegacy || $warehouseIds->isEmpty()) {
                        $builder->orWhereDoesntHave('transaction');
                    }
                });
            })
            ->with([
                'receivable:id,invoice,total,paid,customer_id,due_date',
                'receivable.customer:id,name',
                'receivable.transaction:id,warehouse_id',
                'user:id,name',
            ])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($payment) => [
                'id' => $payment->id,
                'invoice' => $payment->receivable?->invoice,
                'customer' => $payment->receivable?->customer?->name ?? 'Umum',
                'amount' => (float) $payment->amount,
                'paid_at' => $payment->paid_at?->format('Y-m-d'),
                'method' => $payment->method,
                'note' => $payment->note,
                'requested_by' => $payment->user?->name,
                'requested_at' => $payment->created_at?->toISOString(),
            ]);
    }

    public function ensureAccess(ReceivablePayment $payment): void
    {
        abort_unless(
            $payment->receivable
                && $this->outletAccessService->canUseWarehouse(
                    request()->user(),
                    $payment->receivable->transaction?->warehouse
                ),
            404
        );
    }

    public function respond(ReceivablePayment $payment, string $status, ?string $note = null): ReceivablePayment
    {
        $actor = request()->user();

        return $status === 'approved'
            ? $this->payReceivableAction->approve($payment, $actor, $note)
            : $this->payReceivableAction->deny($payment, $actor, $note);
    }
}
