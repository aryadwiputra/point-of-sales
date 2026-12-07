<?php

namespace App\Services;

use App\Enums\SalesReturnStatus;
use App\Models\CashierShift;
use App\Models\Outlet;
use App\Models\SalesReturn;
use App\Models\ShiftCashMovement;
use App\Models\Transaction;
use App\Models\TransactionTender;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashierShiftService
{
    public function __construct(private readonly OutletAccessService $outletAccessService) {}

    public function getActiveShiftForUser(int $userId): ?CashierShift
    {
        return CashierShift::query()
            ->with(['user:id,name', 'openedBy:id,name'])
            ->open()
            ->where('user_id', $userId)
            ->latest('opened_at')
            ->first();
    }

    public function requireActiveShiftForUser(int $userId, bool $lockForUpdate = false): CashierShift
    {
        $query = CashierShift::query()
            ->open()
            ->where('user_id', $userId)
            ->latest('opened_at');

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        $shift = $query->first();

        if (! $shift) {
            throw ValidationException::withMessages([
                'shift' => 'Shift kasir belum dibuka.',
            ]);
        }

        return $shift;
    }

    public function openShift(User $cashier, User $actor, int $openingCash, ?string $notes = null, ?int $warehouseId = null): CashierShift
    {
        $existing = CashierShift::query()
            ->open()
            ->where('user_id', $cashier->id)
            ->exists();

        if ($existing) {
            throw ValidationException::withMessages([
                'opening_cash' => 'Kasir ini masih memiliki shift aktif.',
            ]);
        }

        return CashierShift::create([
            'user_id' => $cashier->id,
            'opened_by' => $actor->id,
            'opened_at' => now(),
            'opening_cash' => $openingCash,
            'expected_cash' => $openingCash,
            'notes' => $notes,
            'warehouse_id' => $warehouseId,
            'status' => CashierShift::STATUS_OPEN,
        ]);
    }

    public function calculateSummary(CashierShift $shift): array
    {
        $transactions = Transaction::query()
            ->where('cashier_shift_id', $shift->id);

        $salesReturns = SalesReturn::query()
            ->where('cashier_shift_id', $shift->id)
            ->where('status', 'completed');

        $cashSalesTotal = (int) (clone $transactions)
            ->where('payment_method', 'cash')
            ->where('payment_status', 'paid')
            ->sum('grand_total');

        // Split payments: cash tender portions must count toward the drawer,
        // the parent row's payment_method ('split') puts grand_total in the non-cash bucket.
        $splitCashTenderTotal = (int) TransactionTender::query()
            ->whereHas('transaction', fn ($q) => $q
                ->where('cashier_shift_id', $shift->id)
                ->where('payment_method', 'split')
                ->where('payment_status', 'paid'))
            ->where('method', TransactionTender::METHOD_CASH)
            ->sum('cash_received');

        $cashSalesTotal += $splitCashTenderTotal;

        $nonCashSalesTotal = (int) (clone $transactions)
            ->where('payment_method', '!=', 'cash')
            ->sum('grand_total');

        // Split payments: non-cash portion = grand_total minus cash tenders.
        $nonCashSalesTotal -= $splitCashTenderTotal;

        $cashRefundTotal = (int) (clone $salesReturns)
            ->where('return_type', 'refund_cash')
            ->sum('refund_amount');

        $nonCashRefundTotal = (int) (clone $salesReturns)
            ->where('return_type', '!=', 'refund_cash')
            ->sum(DB::raw('COALESCE(credited_amount, 0)'));

        $transactionsCount = (int) (clone $transactions)->count();
        $salesReturnsCount = (int) (clone $salesReturns)->count();

        $cashInTotal = (int) $shift->cashMovements()
            ->where('type', ShiftCashMovement::TYPE_IN)
            ->sum('amount');
        $cashOutTotal = (int) $shift->cashMovements()
            ->where('type', ShiftCashMovement::TYPE_OUT)
            ->sum('amount');

        $expectedCash = (int) $shift->opening_cash + $cashSalesTotal - $cashRefundTotal + $cashInTotal - $cashOutTotal;

        return [
            'cash_sales_total' => $cashSalesTotal,
            'non_cash_sales_total' => $nonCashSalesTotal,
            'cash_refund_total' => $cashRefundTotal,
            'non_cash_refund_total' => $nonCashRefundTotal,
            'cash_in_total' => $cashInTotal,
            'cash_out_total' => $cashOutTotal,
            'transactions_count' => $transactionsCount,
            'sales_returns_count' => $salesReturnsCount,
            'expected_cash' => $expectedCash,
        ];
    }

    /**
     * Batch variant of calculateSummary() for many open shifts (dashboard live
     * view). Replaces the per-shift N+1 (~9 queries each) with 4 grouped queries.
     * Returns a collection keyed by shift id with identical summary fields.
     */
    public function summariesFor(Collection $shifts): Collection
    {
        if ($shifts->isEmpty()) {
            return collect();
        }

        $ids = $shifts->pluck('id')->all();

        $txRows = Transaction::query()
            ->whereIn('cashier_shift_id', $ids)
            ->groupBy('cashier_shift_id')
            ->selectRaw("
                cashier_shift_id,
                COUNT(*) as transactions_count,
                COALESCE(SUM(CASE WHEN payment_method = 'cash' AND payment_status = 'paid' THEN grand_total ELSE 0 END), 0) as cash_sales_total,
                COALESCE(SUM(CASE WHEN payment_method != 'cash' THEN grand_total ELSE 0 END), 0) as non_cash_sales_total
            ")
            ->get()
            ->keyBy('cashier_shift_id');

        $splitTenderRows = TransactionTender::query()
            ->join('transactions', 'transactions.id', '=', 'transaction_tenders.transaction_id')
            ->whereIn('transactions.cashier_shift_id', $ids)
            ->where('transaction_tenders.method', TransactionTender::METHOD_CASH)
            ->where('transactions.payment_method', 'split')
            ->where('transactions.payment_status', 'paid')
            ->groupBy('transactions.cashier_shift_id')
            ->selectRaw('transactions.cashier_shift_id, COALESCE(SUM(transaction_tenders.cash_received), 0) as split_cash_total')
            ->get()
            ->keyBy('cashier_shift_id');

        $returnRows = SalesReturn::query()
            ->whereIn('cashier_shift_id', $ids)
            ->where('status', SalesReturnStatus::Completed->value)
            ->groupBy('cashier_shift_id')
            ->selectRaw("
                cashier_shift_id,
                COUNT(*) as sales_returns_count,
                COALESCE(SUM(CASE WHEN return_type = 'refund_cash' THEN refund_amount ELSE 0 END), 0) as cash_refund_total,
                COALESCE(SUM(CASE WHEN return_type != 'refund_cash' THEN COALESCE(credited_amount, 0) ELSE 0 END), 0) as non_cash_refund_total
            ")
            ->get()
            ->keyBy('cashier_shift_id');

        $movementRows = ShiftCashMovement::query()
            ->whereIn('cashier_shift_id', $ids)
            ->groupBy('cashier_shift_id')
            ->selectRaw("
                cashier_shift_id,
                COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE 0 END), 0) as cash_in_total,
                COALESCE(SUM(CASE WHEN type = 'out' THEN amount ELSE 0 END), 0) as cash_out_total
            ")
            ->get()
            ->keyBy('cashier_shift_id');

        return $shifts->mapWithKeys(function (CashierShift $shift) use ($txRows, $splitTenderRows, $returnRows, $movementRows) {
            $tx = $txRows->get($shift->id);
            $returns = $returnRows->get($shift->id);
            $movements = $movementRows->get($shift->id);
            $splitCashTotal = (int) ($splitTenderRows->get($shift->id)?->split_cash_total ?? 0);

            $cashSalesTotal = (int) ($tx->cash_sales_total ?? 0) + $splitCashTotal;
            $nonCashSalesTotal = (int) ($tx->non_cash_sales_total ?? 0) - $splitCashTotal;
            $cashRefundTotal = (int) ($returns->cash_refund_total ?? 0);
            $nonCashRefundTotal = (int) ($returns->non_cash_refund_total ?? 0);
            $transactionsCount = (int) ($tx->transactions_count ?? 0);
            $salesReturnsCount = (int) ($returns->sales_returns_count ?? 0);
            $cashInTotal = (int) ($movements->cash_in_total ?? 0);
            $cashOutTotal = (int) ($movements->cash_out_total ?? 0);

            return [$shift->id => [
                'cash_sales_total' => $cashSalesTotal,
                'non_cash_sales_total' => $nonCashSalesTotal,
                'cash_refund_total' => $cashRefundTotal,
                'non_cash_refund_total' => $nonCashRefundTotal,
                'cash_in_total' => $cashInTotal,
                'cash_out_total' => $cashOutTotal,
                'transactions_count' => $transactionsCount,
                'sales_returns_count' => $salesReturnsCount,
                'expected_cash' => (int) $shift->opening_cash + $cashSalesTotal - $cashRefundTotal + $cashInTotal - $cashOutTotal,
            ]];
        });
    }

    public function recordCashMovement(CashierShift $shift, User $actor, string $type, int $amount, ?string $note = null): ShiftCashMovement
    {
        if (! $shift->isOpen()) {
            throw ValidationException::withMessages([
                'shift' => 'Shift sudah ditutup, tidak dapat mencatat pergerakan kas.',
            ]);
        }

        if ($amount <= 0) {
            throw ValidationException::withMessages([
                'amount' => 'Nominal harus lebih besar dari nol.',
            ]);
        }

        if (! in_array($type, [ShiftCashMovement::TYPE_IN, ShiftCashMovement::TYPE_OUT], true)) {
            throw ValidationException::withMessages([
                'type' => 'Tipe pergerakan kas tidak valid.',
            ]);
        }

        return ShiftCashMovement::create([
            'cashier_shift_id' => $shift->id,
            'type' => $type,
            'amount' => $amount,
            'note' => $note,
            'user_id' => $actor->id,
        ]);
    }

    public function closeShift(
        CashierShift $shift,
        User $actor,
        int $actualCash,
        ?string $closeNotes = null,
        bool $forceClose = false
    ): CashierShift {
        if (! $shift->isOpen()) {
            throw ValidationException::withMessages([
                'shift' => 'Shift yang sudah ditutup tidak dapat diubah.',
            ]);
        }

        return DB::transaction(function () use ($shift, $actor, $actualCash, $closeNotes, $forceClose) {
            $lockedShift = CashierShift::query()->lockForUpdate()->findOrFail($shift->id);

            if (! $lockedShift->isOpen()) {
                throw ValidationException::withMessages([
                    'shift' => 'Shift yang sudah ditutup tidak dapat diubah.',
                ]);
            }

            $summary = $this->calculateSummary($lockedShift);
            $cashDifference = $actualCash - $summary['expected_cash'];

            $lockedShift->update([
                'actual_cash' => $actualCash,
                'expected_cash' => $summary['expected_cash'],
                'cash_sales_total' => $summary['cash_sales_total'],
                'non_cash_sales_total' => $summary['non_cash_sales_total'],
                'cash_refund_total' => $summary['cash_refund_total'],
                'non_cash_refund_total' => $summary['non_cash_refund_total'],
                'transactions_count' => $summary['transactions_count'],
                'sales_returns_count' => $summary['sales_returns_count'],
                'cash_difference' => $cashDifference,
                'closed_at' => now(),
                'closed_by' => $actor->id,
                'close_notes' => $closeNotes,
                'status' => $forceClose
                    ? CashierShift::STATUS_FORCE_CLOSED
                    : CashierShift::STATUS_CLOSED,
            ]);

            return $lockedShift->fresh(['user:id,name', 'openedBy:id,name', 'closedBy:id,name']);
        });
    }

    public function summarizeForDisplay(?CashierShift $shift): ?array
    {
        if (! $shift) {
            return null;
        }

        $summary = $this->calculateSummary($shift);

        return [
            'id' => $shift->id,
            'status' => $shift->status?->value,
            'opening_cash' => (int) $shift->opening_cash,
            'opened_at' => optional($shift->opened_at)?->toISOString(),
            'notes' => $shift->notes,
            'warehouse' => $shift->warehouse ? [
                'id' => $shift->warehouse->id,
                'code' => $shift->warehouse->code,
                'name' => $shift->warehouse->name,
            ] : null,
            'user' => $shift->user ? [
                'id' => $shift->user->id,
                'name' => $shift->user->name,
            ] : null,
            ...$summary,
        ];
    }

    public function visibleToUser(Builder $query, User $user): Builder
    {
        if ($user->isSuperAdmin()) {
            return $query;
        }

        if ($user->can('cashier-shifts-force-close')) {
            if (Outlet::active()->count() <= 1) {
                return $query;
            }

            $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id')->all();

            return $query->where(function (Builder $query) use ($user, $warehouseIds) {
                $query->where('user_id', $user->id);
                if ($warehouseIds !== []) {
                    $query->orWhereIn('warehouse_id', $warehouseIds);
                }
            });
        }

        return $query->where('user_id', $user->id);
    }
}
