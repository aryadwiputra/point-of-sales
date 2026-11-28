<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\PayableStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Payable\PayPayableRequest;
use App\Http\Requests\Payable\StorePayableRequest;
use App\Http\Requests\Payable\SupplierStatementRequest;
use App\Http\Traits\ApiResponder;
use App\Models\BankAccount;
use App\Models\Payable;
use App\Models\PayablePayment;
use App\Queries\Payables\PayableQuery;
use App\Services\OutletAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PayableController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly OutletAccessService $outletAccessService,
        private readonly PayableQuery $payableQuery,
    ) {}

    /**
     * GET /api/v1/payables
     * Paginated, filterable payables list.
     */
    public function listPayables(Request $request): JsonResponse
    {
        $filters = [
            'status' => $request->input('status'),
            'supplier' => $request->input('supplier'),
            'invoice' => $request->input('invoice'),
            'due_from' => $request->input('due_from'),
            'due_to' => $request->input('due_to'),
        ];

        $payables = $this->payableQuery->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($payables);
    }

    /**
     * POST /api/v1/payables
     */
    public function storePayable(StorePayableRequest $request): JsonResponse
    {
        $data = $request->validated();

        if (empty($data['document_number'])) {
            $data['document_number'] = 'INV-'.Str::upper(Str::random(8));
        }
        $data['status'] = 'unpaid';
        $data['paid'] = 0;

        $payable = Payable::create($data);

        return $this->created($payable);
    }

    /**
     * GET /api/v1/payables/supplier-statement
     */
    public function supplierStatement(SupplierStatementRequest $request): JsonResponse
    {
        return $this->ok(
            $this->payableQuery->statement($request->user(), (int) $request->input('supplier_id'))
        );
    }

    public function showPayable(Request $request, Payable $payable): JsonResponse
    {
        $this->payableQuery->ensureAccess($request->user(), $payable);
        $payable->load([
            'supplier:id,name,phone,email,address',
            'purchaseOrder:id,warehouse_id,document_number,status',
            'payments' => function ($query) {
                $query->orderByDesc('paid_at')->with(['bankAccount:id,bank_name,account_number,account_name,logo', 'user:id,name']);
            },
        ]);
        $bankAccounts = BankAccount::active()
            ->forOutlet($this->outletAccessService->activeOutlet($request))
            ->ordered()
            ->get(['id', 'bank_name', 'account_number', 'account_name', 'logo']);

        return $this->ok([
            'payable' => $payable,
            'bank_accounts' => $bankAccounts,
        ]);
    }

    /**
     * POST /api/v1/payables/{payable}/pay
     */
    public function payPayable(PayPayableRequest $request, Payable $payable): JsonResponse
    {
        $this->payableQuery->ensureAccess($request->user(), $payable);
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $payable, $request) {
            // ponytail: lock the payable row so concurrent payments cannot double-apply past the remaining balance
            $payable = Payable::whereKey($payable->id)->lockForUpdate()->firstOrFail();

            $remaining = $payable->remaining;
            if ($validated['amount'] > $remaining) {
                throw ValidationException::withMessages([
                    'amount' => 'Nominal melebihi sisa hutang.',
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

            PayablePayment::create([
                'payable_id' => $payable->id,
                'paid_at' => $validated['paid_at'],
                'amount' => $validated['amount'],
                'method' => $validated['method'],
                'bank_account_id' => $validated['bank_account_id'] ?? null,
                'note' => $validated['note'] ?? null,
                'user_id' => $request->user()->id,
            ]);

            $payable->paid = ($payable->paid ?? 0) + $validated['amount'];
            $remaining = max(0, ($payable->total ?? 0) - ($payable->paid ?? 0));
            $payable->status = $remaining <= 0 ? 'paid' : 'partial';
            if ($payable->status !== PayableStatus::Paid && $payable->due_date && now()->gt($payable->due_date)) {
                $payable->status = 'overdue';
            }
            $payable->save();
        });

        return $this->ok(['payable' => $payable->fresh()]);
    }
}
