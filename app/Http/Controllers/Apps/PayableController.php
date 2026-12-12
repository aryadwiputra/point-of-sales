<?php

namespace App\Http\Controllers\Apps;

use App\Actions\Payables\PayPayableAction;
use App\Data\Payables\PayPayableData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Payable\PayPayableRequest;
use App\Http\Requests\Payable\StorePayableRequest;
use App\Http\Requests\Payable\SupplierStatementRequest;
use App\Models\BankAccount;
use App\Models\Payable;
use App\Models\Supplier;
use App\Queries\Payables\PayableQuery;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PayableController extends Controller
{
    public function __construct(
        protected readonly OutletAccessService $outletAccessService,
        protected readonly PayableQuery $payableQuery,
        protected readonly PayPayableAction $payPayableAction,
    ) {}

    public function index(Request $request)
    {
        $filters = [
            'status' => $request->input('status'),
            'supplier' => $request->input('supplier'),
            'invoice' => $request->input('invoice'),
            'due_from' => $request->input('due_from'),
            'due_to' => $request->input('due_to'),
        ];

        $payables = $this->payableQuery->paginate($request->user(), $filters, $this->perPage());

        $suppliers = Supplier::orderBy('name')->get(['id', 'name']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Payables/Index'), [
            'payables' => $payables,
            'filters' => $filters,
            'suppliers' => $suppliers,
        ]);
    }

    public function store(StorePayableRequest $request)
    {
        $data = $request->validated();

        if (! $data['document_number']) {
            $data['document_number'] = 'INV-'.Str::upper(Str::random(8));
        }
        $data['status'] = 'unpaid';
        $data['paid'] = 0;

        Payable::create($data);

        return redirect()
            ->route('payables.index')
            ->with('success', 'Hutang supplier berhasil dibuat.');
    }

    public function show(Payable $payable)
    {
        $this->payableQuery->ensureAccess(request()->user(), $payable);
        $payable->load([
            'supplier:id,name,phone,email,address',
            'purchaseOrder:id,warehouse_id,document_number,status',
            'payments' => function ($query) {
                $query->orderByDesc('paid_at')->with(['bankAccount:id,bank_name,account_number,account_name,logo', 'user:id,name']);
            },
        ]);
        $bankAccounts = BankAccount::active()
            ->forOutlet($this->outletAccessService->activeOutlet(request()))
            ->ordered()
            ->get(['id', 'bank_name', 'account_number', 'account_name', 'logo']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Payables/Show'), [
            'payable' => $payable,
            'bankAccounts' => $bankAccounts,
        ]);
    }

    public function supplierStatement(SupplierStatementRequest $request)
    {
        return response()->json(
            $this->payableQuery->statement($request->user(), (int) $request->input('supplier_id'))
        );
    }

    public function pay(PayPayableRequest $request, Payable $payable)
    {
        $this->payableQuery->ensureAccess($request->user(), $payable);

        $this->payPayableAction->execute(
            $payable,
            PayPayableData::fromArray($request->validated()),
            $request->user(),
            $this->outletAccessService->activeOutlet($request),
        );

        return redirect()
            ->route('payables.show', $payable)
            ->with('success', 'Pembayaran hutang berhasil dicatat.');
    }
}
