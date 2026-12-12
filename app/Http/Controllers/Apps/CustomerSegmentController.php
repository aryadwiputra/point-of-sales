<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerSegment\SaveCustomerSegmentRequest;
use App\Http\Requests\CustomerSegment\StoreCustomerSegmentMemberRequest;
use App\Models\Customer;
use App\Models\CustomerSegment;
use App\Queries\CustomerSegments\CustomerSegmentQuery;
use App\Services\CustomerSegmentationService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerSegmentController extends Controller
{
    public function __construct(
        protected readonly CustomerSegmentationService $segmentationService,
        protected readonly CustomerSegmentQuery $customerSegmentQuery
    ) {}

    public function index(Request $request)
    {
        $filters = [
            'search' => $request->input('search'),
            'type' => $request->input('type'),
        ];

        $segments = $this->customerSegmentQuery->paginate($request, $this->perPage());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerSegments/Index'), [
            'segments' => $segments,
            'filters' => $filters,
        ]);
    }

    public function create()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerSegments/Create'), [
            'segment' => null,
        ]);
    }

    public function store(SaveCustomerSegmentRequest $request)
    {
        $validated = $request->validated();
        $segment = CustomerSegment::query()->create($validated);

        if ($segment->type === CustomerSegment::TYPE_AUTO) {
            $this->segmentationService->syncAutoSegments();
        }

        return redirect()
            ->route('customer-segments.index')
            ->with('success', 'Segment customer berhasil dibuat.');
    }

    public function show(CustomerSegment $customerSegment)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerSegments/Show'), $this->customerSegmentQuery->showData($customerSegment));
    }

    public function edit(CustomerSegment $customerSegment)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CustomerSegments/Edit'), [
            'segment' => $customerSegment,
        ]);
    }

    public function update(SaveCustomerSegmentRequest $request, CustomerSegment $customerSegment)
    {
        $validated = $request->validated();
        $customerSegment->update($validated);

        if ($customerSegment->type === CustomerSegment::TYPE_AUTO) {
            $this->segmentationService->syncAutoSegments();
        }

        return redirect()
            ->route('customer-segments.show', $customerSegment)
            ->with('success', 'Segment customer berhasil diperbarui.');
    }

    public function destroy(CustomerSegment $customerSegment)
    {
        $customerSegment->delete();

        return redirect()
            ->route('customer-segments.index')
            ->with('success', 'Segment customer berhasil dihapus.');
    }

    public function storeMember(StoreCustomerSegmentMemberRequest $request, CustomerSegment $customerSegment)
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

        return back()->with('success', 'Customer ditambahkan ke segment manual.');
    }

    public function destroyMember(CustomerSegment $customerSegment, Customer $customer)
    {
        abort_if($customerSegment->type !== CustomerSegment::TYPE_MANUAL, 422, 'Segment otomatis tidak dapat diubah manual.');

        $manualIds = $customer->segmentMemberships()
            ->where('source', 'manual')
            ->where('customer_segment_id', '!=', $customerSegment->id)
            ->pluck('customer_segment_id')
            ->values()
            ->all();
        $this->segmentationService->syncManualSegments($customer, $manualIds);

        return back()->with('success', 'Customer dihapus dari segment manual.');
    }
}
