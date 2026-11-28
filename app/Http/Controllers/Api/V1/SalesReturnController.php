<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\SalesReturn\CompleteSalesReturnAction;
use App\Actions\SalesReturn\CreateSalesReturnAction;
use App\Actions\SalesReturn\UpdateSalesReturnAction;
use App\Data\SalesReturn\CreateSalesReturnData;
use App\Http\Controllers\Controller;
use App\Http\Requests\SalesReturn\StoreSalesReturnRequest;
use App\Http\Requests\SalesReturn\UpdateSalesReturnRequest;
use App\Http\Traits\ApiResponder;
use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Queries\SalesReturn\SalesReturnQuery;
use App\Services\SalesReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalesReturnController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CreateSalesReturnAction $createSalesReturnAction,
        private readonly UpdateSalesReturnAction $updateSalesReturnAction,
        private readonly CompleteSalesReturnAction $completeSalesReturnAction,
        private readonly SalesReturnService $salesReturnService,
        private readonly SalesReturnQuery $salesReturnQuery,
    ) {}

    public function listReturns(Request $request): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $filters = [
            'code' => $request->input('code'),
            'invoice' => $request->input('invoice'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'return_type' => $request->input('return_type'),
        ];

        $salesReturns = $this->salesReturnQuery
            ->paginate($request->user(), $filters, $this->perPage())
            ->withQueryString();

        return $this->paginated($salesReturns);
    }

    public function showReturn(Request $request, SalesReturn $salesReturn): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);

        return $this->ok($this->salesReturnQuery->transformSalesReturn($salesReturn));
    }

    public function createFor(Request $request, Transaction $transaction): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $transaction = $this->salesReturnQuery->resolveAccessibleTransaction($request->user(), $transaction->id);

        if (! $this->salesReturnQuery->transactionHasReturnableItems($transaction)) {
            return $this->error('Seluruh item transaksi ini sudah habis diretur.', 422);
        }

        return $this->ok($this->salesReturnQuery->transformTransactionForEditor($transaction));
    }

    public function createReturn(StoreSalesReturnRequest $request, Transaction $transaction): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $transaction = $this->salesReturnQuery->resolveAccessibleTransaction($request->user(), $transaction->id);
        $salesReturn = $this->createSalesReturnAction->execute(
            $transaction,
            CreateSalesReturnData::fromArray($request->validated()),
            $request->user(),
        );

        return $this->created($this->salesReturnQuery->transformSalesReturn($salesReturn), 'Draft retur penjualan berhasil dibuat.');
    }

    public function updateReturn(UpdateSalesReturnRequest $request, SalesReturn $salesReturn): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);
        $salesReturn = $this->updateSalesReturnAction->execute(
            $salesReturn,
            CreateSalesReturnData::fromArray($request->validated()),
            $request->user(),
        );

        return $this->ok($this->salesReturnQuery->transformSalesReturn($salesReturn), 'Draft retur penjualan berhasil diperbarui.');
    }

    public function completeReturn(Request $request, SalesReturn $salesReturn): JsonResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);
        $salesReturn = $this->completeSalesReturnAction->execute($salesReturn, $request->user());

        return $this->ok($this->salesReturnQuery->transformSalesReturn($salesReturn), 'Retur penjualan berhasil diselesaikan.');
    }
}
