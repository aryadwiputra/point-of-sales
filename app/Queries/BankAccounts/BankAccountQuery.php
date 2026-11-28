<?php

namespace App\Queries\BankAccounts;

use App\Models\BankAccount;
use App\Models\Outlet;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Gate;

class BankAccountQuery
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    public function forOutlet(?Outlet $outlet): Collection
    {
        return BankAccount::forOutlet($outlet)->ordered()->get();
    }

    public function payload(BankAccount $bankAccount): array
    {
        return [
            'bank_name' => $bankAccount->bank_name,
            'account_number_masked' => $this->auditLogService->maskAccountNumber($bankAccount->account_number),
            'account_name' => $bankAccount->account_name,
            'is_active' => (bool) $bankAccount->is_active,
            'sort_order' => (int) $bankAccount->sort_order,
        ];
    }

    public function ensureVisible(User $user, BankAccount $bankAccount): void
    {
        abort_unless(Gate::forUser($user)->allows('view', $bankAccount), 404);
    }
}
