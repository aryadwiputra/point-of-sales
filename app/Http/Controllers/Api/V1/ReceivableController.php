<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Receivable\CustomerStatementRequest;
use App\Http\Requests\Receivable\PayReceivableRequest;
use App\Http\Requests\Receivable\UpdateCollectionNotesRequest;
use App\Http\Traits\ApiResponder;
use App\Models\BankAccount;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Queries\Receivables\ReceivableQuery;
use App\Services\OutletAccessService;
use App\Services\ReceivableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReceivableController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly ReceivableService $receivableService,
        private readonly OutletAccessService $outletAccessService,
        private readonly ReceivableQuery $receivableQuery,
    ) {}

    /**
     * GET /api/v1/receivables
     * Paginated, filterable receivables list.
     */
    public function listReceivables(Request $request): JsonResponse
    {
        $filters = [
            'status' => $request->input('status'),
            'customer' => $request->input('customer'),
            'invoice' => $request->input('invoice'),
            'due_from' => $request->input('due_from'),
            'due_to' => $request->input('due_to'),
        ];

        $receivables = $this->receivableQuery->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($receivables);
    }

    /**
     * GET /api/v1/receivables/aging
     * Aging summary, top customers, collection rate.
     */
    public function agingSummary(Request $request): JsonResponse
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');

        return $this->ok([
            'aging_summary' => $this->receivableService->getAgingSummary($warehouseIds),
            'top_customers' => $this->receivableService->getTopCustomersByReceivable(10, $warehouseIds),
            'collection_rate' => $this->receivableService->getCollectionRate($warehouseIds),
        ]);
    }

    /**
     * GET /api/v1/receivables/customer-statement
     * Full receivable statement for one customer.
     */
    public function customerStatement(CustomerStatementRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $data = $this->receivableService->getCustomerStatement($validated['customer_id'], $warehouseIds);

        return $this->ok($data);
    }

    /**
     * GET /api/v1/receivables/{receivable}
     */
    public function showReceivable(Request $request, Receivable $receivable): JsonResponse
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);
        $receivable->load([
            'customer:id,name,no_telp',
            'transaction',
            'payments' => function ($query) {
                $query->orderByDesc('paid_at')->with(['bankAccount:id,bank_name,account_number,account_name,logo', 'user:id,name']);
            },
        ]);

        $outlet = $this->outletAccessService->activeOutlet($request);
        $bankAccounts = BankAccount::active()->forOutlet($outlet)->ordered()->get(['id', 'bank_name', 'account_number', 'account_name', 'logo']);

        return $this->ok([
            'receivable' => $receivable,
            'bank_accounts' => $bankAccounts,
        ]);
    }

    /**
     * PATCH /api/v1/receivables/{receivable}/collection-notes
     */
    public function updateCollectionNotes(UpdateCollectionNotesRequest $request, Receivable $receivable): JsonResponse
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);
        $validated = $request->validated();

        $receivable->update(['collection_notes' => $validated['collection_notes'] ?? null]);

        return $this->ok(['receivable' => $receivable->fresh()]);
    }

    /**
     * POST /api/v1/receivables/{receivable}/pay
     */
    public function payReceivable(PayReceivableRequest $request, Receivable $receivable): JsonResponse
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);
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

        return $this->ok(['receivable' => $receivable->fresh()]);
    }
}
