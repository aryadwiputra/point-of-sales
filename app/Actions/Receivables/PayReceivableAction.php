<?php

namespace App\Actions\Receivables;

use App\Data\Receivables\PayReceivableData;
use App\Enums\PaymentApprovalStatus;
use App\Enums\PaymentStatus;
use App\Models\BankAccount;
use App\Models\Outlet;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Setting;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records payments against a customer receivable and syncs the linked transaction status.
 *
 * When the configured threshold is active and a payment exceeds it, the payment is stored as
 * pending and only touches the receivable balance once a manager approves it.
 */
class PayReceivableAction
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function record(Receivable $receivable, PayReceivableData $data, User $actor, ?Outlet $activeOutlet): ReceivablePayment
    {
        return DB::transaction(function () use ($receivable, $data, $actor, $activeOutlet): ReceivablePayment {
            // Lock the receivable row so concurrent payments cannot double-apply past the remaining balance.
            $receivable = Receivable::whereKey($receivable->id)->lockForUpdate()->firstOrFail();

            if ($data->amount > $receivable->remaining) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal melebihi sisa piutang.',
                ]);
            }

            if ($data->bankAccountId !== null) {
                abort_unless(
                    BankAccount::active()->forOutlet($activeOutlet)
                        ->whereKey($data->bankAccountId)->exists(),
                    422,
                    'Rekening bank tidak tersedia untuk outlet aktif.'
                );
            }

            $threshold = $this->threshold();
            $pending = $threshold > 0 && $data->amount > $threshold;

            $payment = ReceivablePayment::create([
                'receivable_id' => $receivable->id,
                'paid_at' => $data->paidAt,
                'amount' => $data->amount,
                'method' => $data->method,
                'bank_account_id' => $data->bankAccountId,
                'note' => $data->note,
                'user_id' => $actor->id,
                'approval_status' => $pending
                    ? PaymentApprovalStatus::Pending->value
                    : PaymentApprovalStatus::Approved->value,
            ]);

            if ($pending) {
                $this->auditLogService->log(
                    event: 'receivable_payment.pending',
                    module: 'receivables',
                    auditable: $payment,
                    description: "Pembayaran piutang {$receivable->invoice} menunggu persetujuan",
                    after: ['approval_status' => PaymentApprovalStatus::Pending->value, 'amount' => $data->amount],
                );

                return $payment;
            }

            $this->applyToReceivable($receivable);

            return $payment;
        });
    }

    public function approve(ReceivablePayment $payment, User $actor, ?string $note = null): ReceivablePayment
    {
        return DB::transaction(function () use ($payment, $actor, $note): ReceivablePayment {
            $receivable = Receivable::whereKey($payment->receivable_id)->lockForUpdate()->firstOrFail();

            if ($payment->paid + $this->appliedSum($receivable) > $receivable->total + 0.001) {
                throw ValidationException::withMessages([
                    'amount' => 'Total pembayaran melebihi piutang.',
                ]);
            }

            $payment->update([
                'approval_status' => PaymentApprovalStatus::Approved->value,
                'approved_by' => $actor->id,
                'approved_at' => now(),
                'approval_note' => $note,
            ]);

            $this->applyToReceivable($receivable->refresh());

            $this->auditLogService->log(
                event: 'receivable_payment.approved',
                module: 'receivables',
                auditable: $payment,
                description: "Pembayaran piutang {$receivable->invoice} disetujui",
                after: ['approval_status' => PaymentApprovalStatus::Approved->value],
            );

            return $payment->refresh();
        });
    }

    public function deny(ReceivablePayment $payment, User $actor, ?string $note = null): ReceivablePayment
    {
        return DB::transaction(function () use ($payment, $actor, $note): ReceivablePayment {
            $payment->update([
                'approval_status' => PaymentApprovalStatus::Denied->value,
                'approved_by' => $actor->id,
                'approved_at' => now(),
                'approval_note' => $note,
            ]);

            $this->applyToReceivable(Receivable::find($payment->receivable_id));

            $this->auditLogService->log(
                event: 'receivable_payment.denied',
                module: 'receivables',
                auditable: $payment,
                description: "Pembayaran piutang {$payment->receivable->invoice} ditolak",
                after: ['approval_status' => PaymentApprovalStatus::Denied->value],
                meta: ['note' => $note],
            );

            return $payment->refresh();
        });
    }

    /**
     * Recomputes the receivable balance from applied payments only, then syncs its status.
     */
    private function applyToReceivable(?Receivable $receivable): void
    {
        if (! $receivable) {
            return;
        }

        $paid = $this->appliedSum($receivable);
        $receivable->paid = $paid;

        $remaining = max(0, ($receivable->total ?? 0) - $paid);
        $receivable->status = $remaining <= 0
            ? PaymentStatus::Paid->value
            : ($paid > 0 ? PaymentStatus::Partial->value : PaymentStatus::Unpaid->value);

        if ($receivable->status !== PaymentStatus::Paid && $receivable->due_date && now()->gt($receivable->due_date)) {
            $receivable->status = PaymentStatus::Overdue->value;
        }

        $receivable->save();

        if ($receivable->transaction) {
            $receivable->transaction->update([
                'payment_status' => $receivable->status === PaymentStatus::Paid
                    ? PaymentStatus::Paid->value
                    : PaymentStatus::Unpaid->value,
            ]);
        }
    }

    private function appliedSum(Receivable $receivable): float
    {
        return round(
            ReceivablePayment::where('receivable_id', $receivable->id)->applied()->sum('amount'),
            2
        );
    }

    private function threshold(): float
    {
        return (float) Setting::get('receivable_payment_approval_threshold', 0);
    }
}
