<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use App\Queries\DiscountApprovals\DiscountApprovalQuery;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DiscountApprovalController extends Controller
{
    public function __construct(
        protected readonly DiscountApprovalQuery $discountApprovalQuery,
    ) {}

    public function pending()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/DiscountApprovals'), [
            'pendingTransactions' => $this->discountApprovalQuery->pendingFor(request()->user()),
        ]);
    }

    public function approve(Transaction $transaction)
    {
        abort_if($transaction->discount_approval_status !== 'pending', 404);
        $this->discountApprovalQuery->ensureOutletAccess($transaction);

        $this->discountApprovalQuery->logAndUpdate($transaction, 'approved');

        return back()->with('success', 'Diskon disetujui.');
    }

    public function deny(Request $request, Transaction $transaction)
    {
        abort_if($transaction->discount_approval_status !== 'pending', 404);
        $this->discountApprovalQuery->ensureOutletAccess($transaction);

        $this->discountApprovalQuery->logAndUpdate($transaction, 'denied', $request->notes);

        return back()->with('success', 'Diskon ditolak.');
    }
}
