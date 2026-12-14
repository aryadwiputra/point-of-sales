<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Receivables\PayReceivableAction;
use App\Data\Receivables\PayReceivableData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Receivable\CustomerStatementRequest;
use App\Http\Requests\Receivable\PayReceivableRequest;
use App\Http\Requests\Receivable\RespondReceivablePaymentRequest;
use App\Http\Requests\Receivable\UpdateCollectionNotesRequest;
use App\Models\BankAccount;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Setting;
use App\Queries\Receivables\ReceivableApprovalQuery;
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
        protected readonly ReceivableApprovalQuery $receivableApprovalQuery,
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
                $query->orderByDesc('paid_at')->with([
                    'bankAccount:id,bank_name,account_number,account_name,logo',
                    'user:id,name',
                    'approver:id,name',
                ]);
            },
        ]);

        $outlet = $this->outletAccessService->activeOutlet(request());
        $bankAccounts = BankAccount::active()->forOutlet($outlet)->ordered()->get(['id', 'bank_name', 'account_number', 'account_name', 'logo']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Receivables/Show'), [
            'receivable' => $receivable,
            'bankAccounts' => $bankAccounts,
            'approvalThreshold' => (float) Setting::get('receivable_payment_approval_threshold', 0),
        ]);
    }

    public function pay(PayReceivableRequest $request, Receivable $receivable)
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);

        $payment = $this->payReceivableAction->record(
            $receivable,
            PayReceivableData::fromArray($request->validated()),
            $request->user(),
            $this->outletAccessService->activeOutlet($request),
        );

        return redirect()
            ->route('receivables.show', $receivable)
            ->with('success', $payment->isPending()
                ? 'Pembayaran piutang diajukan — menunggu persetujuan.'
                : 'Pembayaran piutang berhasil dicatat.');
    }

    public function pendingApprovals()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/ReceivableApprovals'), [
            'pendingPayments' => $this->receivableApprovalQuery->pendingFor(request()->user()),
        ]);
    }

    public function approvePayment(RespondReceivablePaymentRequest $request, ReceivablePayment $payment)
    {
        $this->receivableApprovalQuery->ensureAccess($payment);

        $this->receivableApprovalQuery->respond($payment, 'approved', $request->notes);

        return back()->with('success', 'Pembayaran piutang disetujui.');
    }

    public function denyPayment(RespondReceivablePaymentRequest $request, ReceivablePayment $payment)
    {
        $this->receivableApprovalQuery->ensureAccess($payment);

        $this->receivableApprovalQuery->respond($payment, 'denied', $request->notes);

        return back()->with('success', 'Pembayaran piutang ditolak.');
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
