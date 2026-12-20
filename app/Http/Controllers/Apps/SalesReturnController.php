<?php

namespace App\Http\Controllers\Apps;

use App\Actions\SalesReturn\CompleteSalesReturnAction;
use App\Actions\SalesReturn\CreateSalesReturnAction;
use App\Actions\SalesReturn\UpdateSalesReturnAction;
use App\Data\SalesReturn\CreateSalesReturnData;
use App\Http\Controllers\Controller;
use App\Http\Requests\SalesReturn\StoreSalesReturnRequest;
use App\Http\Requests\SalesReturn\UpdateSalesReturnRequest;
use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Queries\SalesReturn\SalesReturnQuery;
use App\Services\OutletAccessService;
use App\Services\SalesReturnService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SalesReturnController extends Controller
{
    public function __construct(
        protected readonly CreateSalesReturnAction $createSalesReturnAction,
        protected readonly UpdateSalesReturnAction $updateSalesReturnAction,
        protected readonly CompleteSalesReturnAction $completeSalesReturnAction,
        protected readonly SalesReturnService $salesReturnService,
        protected readonly SalesReturnQuery $salesReturnQuery,
        protected readonly OutletAccessService $outletAccessService
    ) {}

    public function index(Request $request): Response
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $filters = [
            'code' => $request->input('code'),
            'invoice' => $request->input('invoice'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'return_type' => $request->input('return_type'),
        ];

        $salesReturns = $this->salesReturnQuery->paginate(
            $request->user(),
            $filters,
            $this->perPage(),
        )->withQueryString();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/SalesReturns/Index'), [
            'salesReturns' => $salesReturns,
            'filters' => $filters,
        ]);
    }

    public function create(Request $request, Transaction $transaction): Response|RedirectResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $transaction = $this->salesReturnQuery->resolveAccessibleTransaction($request->user(), $transaction->id);

        if (! $this->salesReturnQuery->transactionHasReturnableItems($transaction)) {
            return to_route('transactions.history')->with('error', 'Seluruh item transaksi ini sudah habis diretur.');
        }

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/SalesReturns/Create'), [
            'transaction' => $this->salesReturnQuery->transformTransactionForEditor($transaction),
        ]);
    }

    public function store(StoreSalesReturnRequest $request, Transaction $transaction): RedirectResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $transaction = $this->salesReturnQuery->resolveAccessibleTransaction($request->user(), $transaction->id);
        $salesReturn = $this->createSalesReturnAction->execute(
            $transaction,
            CreateSalesReturnData::fromArray($request->validated()),
            $request->user(),
        );

        return to_route('sales-returns.show', $salesReturn)->with('success', 'Draft retur penjualan berhasil dibuat.');
    }

    public function show(Request $request, SalesReturn $salesReturn): Response
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/SalesReturns/Show'), [
            'salesReturn' => $this->salesReturnQuery->transformSalesReturn($salesReturn),
            'transaction' => $this->salesReturnQuery->transformTransactionForEditor($salesReturn->transaction, $salesReturn),
        ]);
    }

    public function update(UpdateSalesReturnRequest $request, SalesReturn $salesReturn): RedirectResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);
        $this->updateSalesReturnAction->execute(
            $salesReturn,
            CreateSalesReturnData::fromArray($request->validated()),
            $request->user(),
        );

        return back()->with('success', 'Draft retur penjualan berhasil diperbarui.');
    }

    public function complete(Request $request, SalesReturn $salesReturn): RedirectResponse
    {
        $this->salesReturnService->ensureSalesReturnTablesExist();

        $salesReturn = $this->salesReturnQuery->resolveAccessibleSalesReturn($request->user(), $salesReturn->id);
        $this->completeSalesReturnAction->execute($salesReturn, $request->user());

        return back()->with('success', 'Retur penjualan berhasil diselesaikan.');
    }
}
