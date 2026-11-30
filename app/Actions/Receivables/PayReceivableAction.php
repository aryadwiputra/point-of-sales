<?php

namespace App\Actions\Receivables;

use App\Data\Receivables\PayReceivableData;
use App\Enums\PaymentStatus;
use App\Models\BankAccount;
use App\Models\Outlet;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records a payment against a customer receivable and syncs its linked transaction status.
 */
class PayReceivableAction
{
    public function execute(Receivable $receivable, PayReceivableData $data, User $actor, ?Outlet $activeOutlet): Receivable
    {
        return DB::transaction(function () use ($receivable, $data, $actor, $activeOutlet): Receivable {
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

            ReceivablePayment::create([
                'receivable_id' => $receivable->id,
                'paid_at' => $data->paidAt,
                'amount' => $data->amount,
                'method' => $data->method,
                'bank_account_id' => $data->bankAccountId,
                'note' => $data->note,
                'user_id' => $actor->id,
            ]);

            $receivable->paid = ($receivable->paid ?? 0) + $data->amount;
            $remaining = max(0, ($receivable->total ?? 0) - ($receivable->paid ?? 0));
            $receivable->status = $remaining <= 0 ? PaymentStatus::Paid->value : PaymentStatus::Partial->value;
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

            return $receivable;
        });
    }
}
