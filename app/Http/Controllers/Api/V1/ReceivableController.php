<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Receivables\PayReceivableAction;
use App\Data\Receivables\PayReceivableData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Receivable\CustomerStatementRequest;
use App\Http\Requests\Receivable\PayReceivableRequest;
use App\Http\Requests\Receivable\RespondReceivablePaymentRequest;
use App\Http\Requests\Receivable\UpdateCollectionNotesRequest;
use App\Http\Traits\ApiResponder;
use App\Models\BankAccount;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Queries\Receivables\ReceivableApprovalQuery;
use App\Queries\Receivables\ReceivableQuery;
use App\Services\OutletAccessService;
use App\Services\ReceivableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReceivableController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly ReceivableService $receivableService,
        private readonly OutletAccessService $outletAccessService,
        private readonly ReceivableQuery $receivableQuery,
        private readonly ReceivableApprovalQuery $receivableApprovalQuery,
        private readonly PayReceivableAction $payReceivableAction,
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
     *
     * Returns the recorded payment; when the approval threshold is exceeded the payment is
     * stored as pending and `pending_approval` is true.
     */
    public function payReceivable(PayReceivableRequest $request, Receivable $receivable): JsonResponse
    {
        $this->receivableQuery->ensureAccess($request->user(), $receivable);

        $payment = $this->payReceivableAction->record(
            $receivable,
            PayReceivableData::fromArray($request->validated()),
            $request->user(),
            $this->outletAccessService->activeOutlet($request),
        );

        return $this->ok([
            'payment' => $payment->fresh(),
            'pending_approval' => $payment->isPending(),
            'receivable' => $payment->receivable?->fresh(),
        ], $payment->isPending() ? 'Menunggu persetujuan' : 'OK', $payment->isPending() ? 202 : 200);
    }

    /**
     * GET /api/v1/receivables/payments/pending
     */
    public function pendingPayments(): JsonResponse
    {
        return $this->ok(['payments' => $this->receivableApprovalQuery->pendingFor(request()->user())]);
    }

    /**
     * POST /api/v1/receivables/payments/{payment}/approve
     */
    public function approvePayment(RespondReceivablePaymentRequest $request, ReceivablePayment $payment): JsonResponse
    {
        $this->receivableApprovalQuery->ensureAccess($payment);

        return $this->ok([
            'payment' => $this->receivableApprovalQuery->respond($payment, 'approved', $request->notes),
        ]);
    }

    /**
     * POST /api/v1/receivables/payments/{payment}/deny
     */
    public function denyPayment(RespondReceivablePaymentRequest $request, ReceivablePayment $payment): JsonResponse
    {
        $this->receivableApprovalQuery->ensureAccess($payment);

        return $this->ok([
            'payment' => $this->receivableApprovalQuery->respond($payment, 'denied', $request->notes),
        ]);
    }
}
