<?php

namespace App\Actions\SalesReturn;

use App\Data\SalesReturn\CreateSalesReturnData;
use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\SalesReturnService;
use Illuminate\Support\Facades\DB;

class CreateSalesReturnAction
{
    public function __construct(
        private readonly SalesReturnService $salesReturnService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(Transaction $transaction, CreateSalesReturnData $data, User $actor): SalesReturn
    {
        $payload = $this->salesReturnService->prepareDraftPayload($transaction, $data);

        $salesReturn = DB::transaction(function () use ($transaction, $payload, $actor) {
            $salesReturn = SalesReturn::create([
                'code' => $this->salesReturnService->generateCode(),
                'transaction_id' => $transaction->id,
                'customer_id' => $transaction->customer_id,
                'cashier_id' => $actor->id,
                'status' => 'draft',
                'return_type' => $payload['return_type'],
                'refund_amount' => $payload['refund_amount'],
                'credited_amount' => $payload['credited_amount'],
                'total_return_amount' => $payload['total_return_amount'],
                'notes' => $payload['notes'],
            ]);

            $salesReturn->items()->createMany($payload['items']);

            return $salesReturn;
        });

        $salesReturn->load('items.product');
        $this->auditLogService->log(
            event: 'sales_return.created',
            module: 'sales_returns',
            auditable: $salesReturn,
            description: 'Draft retur penjualan dibuat.',
            after: $this->salesReturnService->auditPayload($salesReturn),
        );

        return $salesReturn;
    }
}
