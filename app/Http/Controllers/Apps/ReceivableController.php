<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Receivables\PayReceivableAction;
use App\Data\Receivables\PayReceivableData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Receivable\CustomerStatementRequest;
use App\Http\Requests\Receivable\PayReceivableRequest;
use App\Http\Requests\Receivable\UpdateCollectionNotesRequest;
use App\Models\BankAccount;
use App\Models\Receivable;
use App\Queries\Receivables\ReceivableQuery;
use App\Services\OutletAccessService;
use App\Services\ReceivableService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReceivableController extends Controller
{
    public function __construct(
        protected readonly ReceivableService $receivableService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly ReceivableQuery $receivableQuery,
        protected readonly PayReceivableAction $payReceivableAction,
    ) {}

    public function index(Request $request)
    {
        $filters = [
            'status' => $request->input('status'),
            'customer' => $request->input('customer'),
            'invoice' => $request->input('invoice'),
            'due_from' => $request->input('due_from'),
            'due_to' => $request->input('due_to'),
        ];

        $receivables = $this->receivableQuery->paginate($request->user(), $filters, $this->perPage());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Receivables/Index'), [
            'receivables' => $receivables,
            'filters' => $filters,
        ]);
    }

    public function show(Receivable $receivable)
    {
        $this->receivableQuery->ensureAccess(request()->user(), $receivable);
        $receivable->load([
            'customer:id,name,no_telp',
            'transaction',
            'payments' => function ($query) {
                $query->orderByDesc('paid_at')->with(['bankAccount:id,bank_name,account_number,account_name,logo', 'user:id,name']);
            },
        ]);

        $outlet = $this->outletAccessService->activeOutlet(request());
        $bankAccounts = BankAccount::active()->forOutlet($outlet)->ordered()->get(['id', 'bank_name', 'account_number', 'account_name', 'logo']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Receivables/Show'), [
            'receivable' => $receivable,
            'bankAccounts' => $bankAccounts,
        ]);
    }

    public function pay(PayReceivableRequest $request, Receivable $receivable)
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);

        $this->payReceivableAction->execute(
            $receivable,
            PayReceivableData::fromArray($request->validated()),
            $request->user(),
            $this->outletAccessService->activeOutlet($request),
        );

        return redirect()
            ->route('receivables.show', $receivable)
            ->with('success', 'Pembayaran piutang berhasil dicatat.');
    }

    public function aging()
    {
        $warehouseIds = $this->outletAccessService->warehousesFor(request()->user())->pluck('id');
        $summary = $this->receivableService->getAgingSummary($warehouseIds);
        $topCustomers = $this->receivableService->getTopCustomersByReceivable(10, $warehouseIds);
        $collectionRate = $this->receivableService->getCollectionRate($warehouseIds);

        return response()->json([
            'aging_summary' => $summary,
            'top_customers' => $topCustomers,
            'collection_rate' => $collectionRate,
        ]);
    }

    public function customerStatement(CustomerStatementRequest $request)
    {
        $validated = $request->validated();

        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $data = $this->receivableService->getCustomerStatement($validated['customer_id'], $warehouseIds);

        return response()->json($data);
    }

    public function updateCollectionNotes(UpdateCollectionNotesRequest $request, Receivable $receivable)
    {
        $this->receivableQuery->ensureAccess(request()->user(), $receivable);
        $validated = $request->validated();

        $receivable->update(['collection_notes' => $validated['collection_notes'] ?? null]);

        return back()->with('success', 'Catatan penagihan berhasil disimpan.');
    }
}
