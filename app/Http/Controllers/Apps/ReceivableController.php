<?php

namespace App\Http\Controllers\Apps;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Receivable\CustomerStatementRequest;
use App\Http\Requests\Receivable\PayReceivableRequest;
use App\Http\Requests\Receivable\UpdateCollectionNotesRequest;
use App\Models\BankAccount;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Queries\Receivables\ReceivableQuery;
use App\Services\OutletAccessService;
use App\Services\ReceivableService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ReceivableController extends Controller
{
    public function __construct(
        protected readonly ReceivableService $receivableService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly ReceivableQuery $receivableQuery,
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

        return Inertia::render('Dashboard/Receivables/Index', [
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

        return Inertia::render('Dashboard/Receivables/Show', [
            'receivable' => $receivable,
            'bankAccounts' => $bankAccounts,
        ]);
    }

    public function pay(PayReceivableRequest $request, Receivable $receivable)
    {
        $this->receivableQuery->ensureAccess(request()->user(), $receivable);
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $receivable, $request) {
            // ponytail: lock the receivable row so concurrent payments cannot double-apply past the remaining balance
            $receivable = Receivable::whereKey($receivable->id)->lockForUpdate()->firstOrFail();

            $remaining = $receivable->remaining;
            if ($validated['amount'] > $remaining) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal melebihi sisa piutang.',
                ]);
            }

            if (! empty($validated['bank_account_id'])) {
                abort_unless(
                    BankAccount::active()->forOutlet($this->outletAccessService->activeOutlet($request))
                        ->whereKey($validated['bank_account_id'])->exists(),
                    422,
                    'Rekening bank tidak tersedia untuk outlet aktif.'
                );
            }

            ReceivablePayment::create([
                'receivable_id' => $receivable->id,
                'paid_at' => $validated['paid_at'],
                'amount' => $validated['amount'],
                'method' => $validated['method'],
                'bank_account_id' => $validated['bank_account_id'] ?? null,
                'note' => $validated['note'] ?? null,
                'user_id' => $request->user()->id,
            ]);

            $receivable->paid = ($receivable->paid ?? 0) + $validated['amount'];
            $remaining = max(0, ($receivable->total ?? 0) - ($receivable->paid ?? 0));
            $receivable->status = $remaining <= 0 ? PaymentStatus::Paid->value : PaymentStatus::Partial->value;
            if ($receivable->status !== PaymentStatus::Paid && $receivable->due_date && now()->gt($receivable->due_date)) {
                $receivable->status = PaymentStatus::Overdue->value;
            }
            $receivable->save();

            if ($receivable->transaction) {
                $receivable->transaction->update([
                    'payment_status' => $receivable->status === PaymentStatus::Paid
                        ? PaymentStatus::Paid->value
                        : PaymentStatus::Unpaid->value,
                ]);
            }
        });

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
