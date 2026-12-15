<?php

namespace App\Actions\Products;

use App\Models\ProductVariant;
use App\Services\AuditLogService;
use Illuminate\Support\Facades\DB;

class ArchiveProductVariantAction
{
    public function __construct(
        private readonly AuditLogService $auditLogService
    ) {}

    public function execute(ProductVariant $variant): ProductVariant
    {
        return DB::transaction(function () use ($variant): ProductVariant {
            $locked = ProductVariant::lockForUpdate()->findOrFail($variant->id);
            $locked->update(['is_active' => false]);

            $this->auditLogService->log(
                event: 'product.variant_archived',
                module: 'products',
                auditable: $locked,
                description: 'Varian produk diarsipkan.',
                before: ['is_active' => true],
                after: ['is_active' => false]
            );

            return $locked->fresh();
        });
    }
}
