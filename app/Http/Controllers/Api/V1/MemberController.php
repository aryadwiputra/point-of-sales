<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Member\SaveMemberRequest;
use App\Http\Traits\ApiResponder;
use App\Models\Customer;
use App\Queries\Members\MemberQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly MemberQuery $memberQuery,
    ) {}

    /**
     * GET /api/v1/members
     */
    public function listMembers(Request $request): JsonResponse
    {
        return $this->ok($this->memberQuery->indexData($request, $this->perPage()));
    }

    /**
     * GET /api/v1/members/create-data
     */
    public function createData(): JsonResponse
    {
        return $this->ok([
            'tier_options' => $this->memberQuery->tierOptions(),
        ]);
    }

    /**
     * POST /api/v1/members
     */
    public function storeMember(SaveMemberRequest $request): JsonResponse
    {
        $member = Customer::create($this->memberQuery->createPayload($request));

        return $this->created($member);
    }

    /**
     * GET /api/v1/members/{member}
     */
    public function showMember(Customer $member): JsonResponse
    {
        return $this->ok($this->memberQuery->showData($member));
    }

    /**
     * PUT /api/v1/members/{member}
     */
    public function updateMember(SaveMemberRequest $request, Customer $member): JsonResponse
    {
        $member->update($this->memberQuery->updatePayload($request, $member));

        return $this->ok($member->fresh());
    }
}
