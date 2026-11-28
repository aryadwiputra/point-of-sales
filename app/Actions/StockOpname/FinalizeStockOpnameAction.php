<?php

namespace App\Actions\StockOpname;

use App\Models\StockOpname;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\StockOpnameService;
use Illuminate\Support\Facades\DB;

class FinalizeStockOpnameAction
{
    public function __construct(
        private readonly StockOpnameService $stockOpnameService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function execute(StockOpname $stockOpname, User $actor): StockOpname
    {
        $this->stockOpnameService->ensureDraft($stockOpname);

        $stockOpname->load('items.product');
        $beforeStatus = $stockOpname->status;

        $this->stockOpnameService->ensureAdjustmentReasons($stockOpname);

        DB::transaction(function () use ($stockOpname, $actor) {
            foreach ($stockOpname->items as $item) {
                $this->stockOpnameService->applyItemAdjustment($stockOpname, $item, $actor->id);
            }

            $stockOpname->update([
                'status' => 'finalized',
                'finalized_by' => $actor->id,
                'finalized_at' => now(),
            ]);
        });

        $stockOpname->refresh();
        $stockOpname->load('items.product');

        $this->auditLogService->log(
            event: 'stock.opname.finalized',
            module: 'stock',
            auditable: $stockOpname,
            description: 'Stock opname difinalisasi.',
            before: ['status' => $beforeStatus?->value],
            after: ['status' => $stockOpname->status?->value],
            meta: $this->stockOpnameService->auditMeta($stockOpname),
        );

        return $stockOpname;
    }
}
