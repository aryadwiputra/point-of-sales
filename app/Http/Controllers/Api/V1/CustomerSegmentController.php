<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerSegment\SaveCustomerSegmentRequest;
use App\Http\Requests\CustomerSegment\StoreCustomerSegmentMemberRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Customer;
use App\Models\CustomerSegment;
use App\Queries\CustomerSegments\CustomerSegmentQuery;
use App\Services\CustomerSegmentationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerSegmentController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CustomerSegmentationService $segmentationService,
        private readonly CustomerSegmentQuery $customerSegmentQuery,
    ) {}

    /**
     * GET /api/v1/customer-segments
     */
    public function listSegments(Request $request): JsonResponse
    {
        $segments = $this->customerSegmentQuery->paginate($request, $this->perPage());

        return $this->paginated($segments, [
            'rule_types' => [
                ['value' => CustomerSegment::RULE_SPENDING, 'label' => 'Total belanja'],
                ['value' => CustomerSegment::RULE_PURCHASE_FREQUENCY, 'label' => 'Frekuensi pembelian'],
                ['value' => CustomerSegment::RULE_RECEIVABLE_BEHAVIOR, 'label' => 'Perilaku piutang'],
            ],
        ]);
    }

    /**
     * POST /api/v1/customer-segments
     */
    public function storeSegment(SaveCustomerSegmentRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $segment = CustomerSegment::query()->create($validated);

        if ($segment->type === CustomerSegment::TYPE_AUTO) {
            $this->segmentationService->syncAutoSegments();
        }

        return $this->created($segment);
    }

    /**
     * GET /api/v1/customer-segments/{customerSegment}
     */
    public function showSegment(CustomerSegment $customerSegment): JsonResponse
    {
        return $this->ok($this->customerSegmentQuery->showData($customerSegment));
    }

    /**
     * PUT /api/v1/customer-segments/{customerSegment}
     */
    public function updateSegment(SaveCustomerSegmentRequest $request, CustomerSegment $customerSegment): JsonResponse
    {
        $validated = $request->validated();
        $customerSegment->update($validated);

        if ($customerSegment->type === CustomerSegment::TYPE_AUTO) {
            $this->segmentationService->syncAutoSegments();
        }

        return $this->ok($customerSegment);
    }

    /**
     * DELETE /api/v1/customer-segments/{customerSegment}
     */
    public function destroySegment(CustomerSegment $customerSegment): JsonResponse
    {
        $customerSegment->delete();

        return $this->noContent();
    }

    /**
     * POST /api/v1/customer-segments/{customerSegment}/members
     */
    public function addMember(StoreCustomerSegmentMemberRequest $request, CustomerSegment $customerSegment): JsonResponse
    {
        $validated = $request->validated();

        $customer = Customer::findOrFail($validated['customer_id']);
        $manualIds = $customer->segmentMemberships()
            ->where('source', 'manual')
            ->pluck('customer_segment_id')
            ->push($customerSegment->id)
            ->unique()
            ->values()
            ->all();
        $this->segmentationService->syncManualSegments($customer, $manualIds);

        return $this->ok(['added' => true]);
    }

    /**
     * DELETE /api/v1/customer-segments/{customerSegment}/members/{customer}
     */
    public function removeMember(CustomerSegment $customerSegment, Customer $customer): JsonResponse
    {
        abort_if($customerSegment->type !== CustomerSegment::TYPE_MANUAL, 422, 'Segment otomatis tidak dapat diubah manual.');

        $manualIds = $customer->segmentMemberships()
            ->where('source', 'manual')
            ->where('customer_segment_id', '!=', $customerSegment->id)
            ->pluck('customer_segment_id')
            ->values()
            ->all();
        $this->segmentationService->syncManualSegments($customer, $manualIds);

        return $this->ok(['removed' => true]);
    }
}
