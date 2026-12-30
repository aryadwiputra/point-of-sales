<?php

namespace App\Listeners;

use App\Events\TransactionCompleted;
use App\Models\User;
use App\Services\AuditLogService;

class RecordTransactionAudit
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function handle(TransactionCompleted $event): void
    {
        $transaction = $event->transaction;
        $actor = User::find($event->actorId);

        $this->auditLogService->log(
            event: 'transaction.completed',
            module: 'transactions',
            auditable: $transaction,
            description: "Transaksi {$transaction->invoice} selesai.",
            after: [
                'invoice' => $transaction->invoice,
                'grand_total' => (int) $transaction->grand_total,
                'payment_method' => $transaction->payment_method,
                'payment_status' => $transaction->payment_status?->value,
                'order_type' => $transaction->order_type?->value,
                'source' => $transaction->source?->value,
                'warehouse_id' => $transaction->warehouse_id,
                'cashier_id' => $transaction->cashier_id,
            ],
            actor: $actor,
        );
    }
}
