<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\SaveMemberRequest;
use App\Models\Customer;
use App\Queries\Members\MemberQuery;
use App\Services\AuditLogService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Laravolt\Indonesia\Models\City;
use Laravolt\Indonesia\Models\District;
use Laravolt\Indonesia\Models\Province;
use Laravolt\Indonesia\Models\Village;

class MemberController extends Controller
{
    public function __construct(
        protected readonly MemberQuery $memberQuery,
        protected readonly AuditLogService $auditLogService
    ) {}

    private function auditPayload(Customer $member): array
    {
        return $this->auditLogService->only($member->toArray(), [
            'name', 'no_telp', 'address', 'member_code', 'loyalty_tier', 'is_loyalty_member',
        ]);
    }

    public function index(Request $request)
    {
        $data = $this->memberQuery->indexData($request, $this->perPage());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Members/Index'), [
            'members' => $data['members'],
            'filters' => $data['filters'],
            'tierOptions' => $data['tier_options'],
            'summary' => $data['summary'],
        ]);
    }

    public function create()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Members/Create'), [
            'provinces' => Province::select('code', 'name')->orderBy('name')->get(),
            'tierOptions' => $this->memberQuery->tierOptions(),
        ]);
    }

    public function store(SaveMemberRequest $request)
    {
        $member = Customer::create($this->memberQuery->createPayload($request));

        $this->auditLogService->log(
            event: 'member.created',
            module: 'members',
            auditable: $member,
            description: 'Member baru dibuat.',
            after: $this->auditPayload($member->fresh()),
        );

        return to_route('members.index');
    }

    public function show(Customer $member)
    {
        $data = $this->memberQuery->showData($member);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Members/Show'), [
            'member' => $data['member'],
            'portalUrl' => route('portal.customer', ['token' => $member->ensurePortalToken()]),
            'segments' => $data['segments'],
            'stats' => $data['stats'],
            'recentTransactions' => $data['recent_transactions'],
            'frequentProducts' => $data['frequent_products'],
            'rewardHistory' => $data['reward_history'],
            'vouchers' => $data['vouchers'],
        ]);
    }

    public function edit(Customer $member)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Members/Edit'), [
            'member' => $member,
            'tierOptions' => $this->memberQuery->tierOptions(),
            'provinces' => Province::select('code', 'name')->orderBy('name')->get(),
            'regencies' => $member->province_id
                ? City::where('province_code', $member->province_id)->select('code', 'name')->orderBy('name')->get()
                : [],
            'districts' => $member->regency_id
                ? District::where('city_code', $member->regency_id)->select('code', 'name')->orderBy('name')->get()
                : [],
            'villages' => $member->district_id
                ? Village::where('district_code', $member->district_id)->select('code', 'name')->orderBy('name')->get()
                : [],
        ]);
    }

    public function update(SaveMemberRequest $request, Customer $member)
    {
        $before = $this->auditPayload($member);

        $member->update($this->memberQuery->updatePayload($request, $member));

        $this->auditLogService->log(
            event: 'member.updated',
            module: 'members',
            auditable: $member,
            description: 'Data member diperbarui.',
            before: $before,
            after: $this->auditPayload($member->fresh()),
        );

        return to_route('members.show', $member);
    }
}
