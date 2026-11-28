<?php

namespace App\Actions\SalesReturn;

use App\Data\SalesReturn\CreateSalesReturnData;
use App\Models\SalesReturn;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\SalesReturnService;
use Illuminate\Support\Facades\DB;

class UpdateSalesReturnAction
{
    public function __construct(
        private readonly SalesReturnService $salesReturnService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(SalesReturn $salesReturn, CreateSalesReturnData $data, User $actor): SalesReturn
    {
        $this->salesReturnService->ensureDraft($salesReturn);
        $before = $this->salesReturnService->auditPayload($salesReturn);

        $payload = $this->salesReturnService->prepareDraftPayload(
            $salesReturn->transaction,
            $data,
            $salesReturn->id,
        );

        DB::transaction(function () use ($salesReturn, $payload) {
            $salesReturn->update([
                'return_type' => $payload['return_type'],
                'refund_amount' => $payload['refund_amount'],
                'credited_amount' => $payload['credited_amount'],
                'total_return_amount' => $payload['total_return_amount'],
                'notes' => $payload['notes'],
            ]);

            $salesReturn->items()->delete();
            $salesReturn->items()->createMany($payload['items']);
        });

        $salesReturn->refresh();
        $salesReturn->load('items.product');
        $this->auditLogService->log(
            event: 'sales_return.updated',
            module: 'sales_returns',
            auditable: $salesReturn,
            description: 'Draft retur penjualan diperbarui.',
            before: $before,
            after: $this->salesReturnService->auditPayload($salesReturn),
        );

        return $salesReturn;
    }
}
