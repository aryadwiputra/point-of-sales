<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerVoucher\SaveCustomerVoucherRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Queries\CustomerVouchers\CustomerVoucherQuery;
use App\Services\AuditLogService;
use App\Services\OutletAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerVoucherController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
        private readonly CustomerVoucherQuery $customerVoucherQuery,
    ) {}

    /**
     * GET /api/v1/customer-vouchers
     */
    public function listVouchers(Request $request): JsonResponse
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

        return $this->paginated($vouchers);
    }

    /**
     * GET /api/v1/customer-vouchers/create
     */
    public function createData(): JsonResponse
    {
        return $this->ok([
            'customers' => Customer::orderBy('name')->get([
                'id', 'name', 'no_telp', 'is_loyalty_member', 'loyalty_tier', 'loyalty_points',
            ]),
            'discount_types' => [
                ['value' => CustomerVoucher::TYPE_FIXED_AMOUNT, 'label' => 'Nominal'],
                ['value' => CustomerVoucher::TYPE_PERCENTAGE, 'label' => 'Persentase'],
            ],
        ]);
    }

    /**
     * POST /api/v1/customer-vouchers
     */
    public function storeVoucher(SaveCustomerVoucherRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $voucher = CustomerVoucher::create([
            ...$validated,
            'outlet_id' => $this->outletAccessService->activeOutlet($request)?->id,
            'created_by' => $request->user()?->id,
            'code' => empty($validated['code']) ? $this->customerVoucherQuery->generateCode() : $validated['code'],
        ]);

        $this->auditLogService->log(
            event: 'customer_voucher.created',
            module: 'customer_vouchers',
            auditable: $voucher,
            description: 'Voucher customer dibuat.',
            after: $this->customerVoucherQuery->auditPayload($voucher->fresh('customer'))
        );

        return $this->created($voucher->fresh('customer'));
    }

    /**
     * GET /api/v1/customer-vouchers/{customerVoucher}
     */
    public function showVoucher(CustomerVoucher $customerVoucher): JsonResponse
    {
        abort_unless($this->customerVoucherQuery->canUse(request()->user(), $customerVoucher), 404);

        return $this->ok($customerVoucher->load('customer:id,name,no_telp', 'creator:id,name'));
    }

    /**
     * PUT /api/v1/customer-vouchers/{customerVoucher}
     */
    public function updateVoucher(SaveCustomerVoucherRequest $request, CustomerVoucher $customerVoucher): JsonResponse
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

        return $this->ok($customerVoucher->fresh('customer'));
    }

    /**
     * DELETE /api/v1/customer-vouchers/{customerVoucher}
     */
    public function destroyVoucher(CustomerVoucher $customerVoucher): JsonResponse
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

        return $this->noContent();
    }
}
