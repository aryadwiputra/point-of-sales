<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Models\Transaction;
use App\Queries\DiscountApprovals\DiscountApprovalQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscountApprovalController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly DiscountApprovalQuery $discountApprovalQuery,
    ) {}

    /**
     * GET /api/v1/discount-approvals
     * Pending discount approvals for the current user's outlets.
     */
    public function listPending(Request $request): JsonResponse
    {
        return $this->ok([
            'pending' => $this->discountApprovalQuery->pendingFor($request->user())->all(),
        ]);
    }

    /**
     * POST /api/v1/discount-approvals/{transaction}/approve
     * Approve the discount on a pending transaction.
     */
    public function approve(Transaction $transaction): JsonResponse
    {
        abort_if($transaction->discount_approval_status !== 'pending', 404);
        $this->discountApprovalQuery->ensureOutletAccess($transaction);

        $this->discountApprovalQuery->logAndUpdate($transaction, 'approved');

        return $this->ok($transaction->fresh(), 'Diskon disetujui.');
    }

    /**
     * POST /api/v1/discount-approvals/{transaction}/deny
     * Deny the discount on a pending transaction; discount is re-added to grand total.
     */
    public function deny(Request $request, Transaction $transaction): JsonResponse
    {
        abort_if($transaction->discount_approval_status !== 'pending', 404);
        $this->discountApprovalQuery->ensureOutletAccess($transaction);

        $this->discountApprovalQuery->logAndUpdate($transaction, 'denied', $request->votes);

        return $this->ok($transaction->fresh(), 'Diskon ditolak.');
    }
}
