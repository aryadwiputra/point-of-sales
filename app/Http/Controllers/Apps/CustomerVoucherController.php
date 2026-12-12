<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerVoucher\SaveCustomerVoucherRequest;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Queries\CustomerVouchers\CustomerVoucherQuery;
use App\Services\AuditLogService;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerVoucherController extends Controller
{
    public function __construct(
        protected readonly AuditLogService $auditLogService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly CustomerVoucherQuery $customerVoucherQuery
    ) {}

    public function index(Request $request)
    {
        $filters = [
            'search' => $request->input('search'),
            'status' => $request->input('status'),
        ];

        $vouchers = $this->customerVoucherQuery->paginate(
            $this->outletAccessService->activeOutlet($request),
            $filters,
            $this->perPage(),
        );

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerVouchers/Index'), [
            'vouchers' => $vouchers,
            'filters' => $filters,
        ]);
    }

    public function create()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerVouchers/Create'), [
            'customers' => Customer::orderBy('name')->get(['id', 'name', 'no_telp', 'is_loyalty_member', 'loyalty_tier', 'loyalty_points']),
        ]);
    }

    public function store(SaveCustomerVoucherRequest $request)
    {
        $validated = $request->validated();

        $voucher = CustomerVoucher::create([
            ...$validated,
            'outlet_id' => $this->outletAccessService->activeOutlet($request)?->id,
            'created_by' => $request->user()?->id,
            'code' => $validated['code'] ?: $this->customerVoucherQuery->generateCode(),
        ]);

        $this->auditLogService->log(
            event: 'customer_voucher.created',
            module: 'customer_vouchers',
            auditable: $voucher,
            description: 'Voucher customer dibuat.',
            after: $this->customerVoucherQuery->auditPayload($voucher->fresh('customer'))
        );

        return redirect()
            ->route('customer-vouchers.index')
            ->with('success', 'Voucher customer berhasil dibuat.');
    }

    public function edit(CustomerVoucher $customerVoucher)
    {
        abort_unless($this->customerVoucherQuery->canUse(request()->user(), $customerVoucher), 404);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerVouchers/Edit'), [
            'voucher' => $customerVoucher->load('customer:id,name,no_telp'),
            'customers' => Customer::orderBy('name')->get(['id', 'name', 'no_telp', 'is_loyalty_member', 'loyalty_tier', 'loyalty_points']),
        ]);
    }

    public function update(SaveCustomerVoucherRequest $request, CustomerVoucher $customerVoucher)
    {
        $before = $this->customerVoucherQuery->auditPayload($customerVoucher);
        $validated = $request->validated();

        $customerVoucher->update([
            ...$validated,
            'code' => $validated['code'] ?: $customerVoucher->code,
        ]);

        $this->auditLogService->log(
            event: 'customer_voucher.updated',
            module: 'customer_vouchers',
            auditable: $customerVoucher,
            description: 'Voucher customer diperbarui.',
            before: $before,
            after: $this->customerVoucherQuery->auditPayload($customerVoucher->fresh('customer'))
        );

        return redirect()
            ->route('customer-vouchers.index')
            ->with('success', 'Voucher customer berhasil diperbarui.');
    }

    public function destroy(CustomerVoucher $customerVoucher)
    {
        abort_unless($this->customerVoucherQuery->canUse(request()->user(), $customerVoucher), 404);

        $before = $this->customerVoucherQuery->auditPayload($customerVoucher);
        $customerVoucher->delete();

        $this->auditLogService->log(
            event: 'customer_voucher.deleted',
            module: 'customer_vouchers',
            auditable: $customerVoucher,
            description: 'Voucher customer dihapus.',
            before: $before
        );

        return back()->with('success', 'Voucher customer berhasil dihapus.');
    }
}
