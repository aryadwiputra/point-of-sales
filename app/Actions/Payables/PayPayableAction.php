<?php

namespace App\Actions\Payables;

use App\Data\Payables\PayPayableData;
use App\Enums\PayableStatus;
use App\Models\BankAccount;
use App\Models\Outlet;
use App\Models\Payable;
use App\Models\PayablePayment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records a payment against a supplier payable within a locked database transaction.
 */
class PayPayableAction
{
    public function execute(Payable $payable, PayPayableData $data, User $actor, ?Outlet $activeOutlet): Payable
    {
        return DB::transaction(function () use ($payable, $data, $actor, $activeOutlet): Payable {
            // Lock the payable row so concurrent payments cannot double-apply past the remaining balance.
            $payable = Payable::whereKey($payable->id)->lockForUpdate()->firstOrFail();

            if ($data->amount > $payable->remaining) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal melebihi sisa hutang.',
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

            PayablePayment::create([
                'payable_id' => $payable->id,
                'paid_at' => $data->paidAt,
                'amount' => $data->amount,
                'method' => $data->method,
                'bank_account_id' => $data->bankAccountId,
                'note' => $data->note,
                'user_id' => $actor->id,
            ]);

            $payable->paid = ($payable->paid ?? 0) + $data->amount;
            $remaining = max(0, ($payable->total ?? 0) - ($payable->paid ?? 0));
            $payable->status = $remaining <= 0 ? PayableStatus::Paid->value : PayableStatus::Partial->value;
            if ($payable->status !== PayableStatus::Paid && $payable->due_date && now()->gt($payable->due_date)) {
                $payable->status = PayableStatus::Overdue->value;
            }
            $payable->save();

            return $payable;
        });
    }
}
