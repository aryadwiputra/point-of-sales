<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SupplierReturn\StoreSupplierReturnRequest;
use App\Http\Traits\ApiResponder;
use App\Models\SupplierReturn;
use App\Queries\SupplierReturns\SupplierReturnQuery;
use App\Services\SupplierReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierReturnController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly SupplierReturnService $supplierReturnService,
        private readonly SupplierReturnQuery $supplierReturnQuery,
    ) {}

    /**
     * GET /api/v1/supplier-returns
     * Paginated supplier return list with filters.
     */
    public function listReturns(Request $request): JsonResponse
    {
        $filters = [
            'status' => $request->input('status'),
            'supplier' => $request->input('supplier'),
            'search' => $request->input('search'),
        ];

        $returns = $this->supplierReturnQuery
            ->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($returns);
    }

    /**
     * GET /api/v1/supplier-returns/create
     * Reference data (suppliers, goods receivings, products) for creating a return.
     */
    public function createData(Request $request): JsonResponse
    {
        $supplierId = $request->input('supplier_id');

        return $this->ok($this->supplierReturnQuery->createData(
            $request->user(),
            $supplierId ? (int) $supplierId : null,
        ));
    }

    /**
     * POST /api/v1/supplier-returns
     * Create a supplier return.
     */
    public function storeReturn(StoreSupplierReturnRequest $request): JsonResponse
    {
        $data = $request->validated();

        $return = $this->supplierReturnService->createReturn(
            $data,
            $data['items'],
            $request->user()->id,
        );

        return $this->created($this->supplierReturnQuery->returnDetail($return), 'Retur supplier berhasil dibuat.');
    }

    /**
     * GET /api/v1/supplier-returns/{supplierReturn}
     * Supplier return detail.
     */
    public function showReturn(SupplierReturn $supplierReturn): JsonResponse
    {
        $this->supplierReturnQuery->ensureAccess(request()->user(), $supplierReturn);

        return $this->ok($this->supplierReturnQuery->returnDetail($supplierReturn));
    }

    /**
     * POST /api/v1/supplier-returns/{supplierReturn}/complete
     * Complete a draft supplier return.
     */
    public function completeReturnApi(Request $request, SupplierReturn $supplierReturn): JsonResponse
    {
        $this->supplierReturnQuery->ensureAccess($request->user(), $supplierReturn);

        if ($supplierReturn->status !== 'draft') {
            return $this->error('Hanya retur dengan status draft yang bisa diselesaikan.', 422);
        }

        $this->supplierReturnService->complete($supplierReturn, $request->user()->id);

        return $this->ok($this->supplierReturnQuery->returnDetail($supplierReturn->fresh()), 'Retur supplier berhasil diselesaikan.');
    }

    /**
     * POST /api/v1/supplier-returns/{supplierReturn}/cancel
     * Cancel a draft supplier return.
     */
    public function cancelReturnApi(Request $request, SupplierReturn $supplierReturn): JsonResponse
    {
        $this->supplierReturnQuery->ensureAccess($request->user(), $supplierReturn);

        if (! in_array($supplierReturn->status, ['draft'])) {
            return $this->error('Retur tidak dapat dibatalkan.', 422);
        }

        $this->supplierReturnService->cancel($supplierReturn);

        return $this->ok(null, 'Retur supplier dibatalkan.');
    }
}
