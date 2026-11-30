<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Queries\Users\UserQuery;
use App\Services\AuditLogService;
use DomainException;
use Illuminate\Support\Facades\DB;

/**
 * Deletes selected users after enforcing self-deletion and last-super-admin guards.
 */
class DeleteUsersAction
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly UserQuery $userQuery,
    ) {}

    public function execute(string $rawIds, ?int $actorId): void
    {
        $ids = collect(explode(',', $rawIds))
            ->map(fn ($value) => (int) trim($value))
            ->filter()
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            throw new DomainException('Tidak ada pengguna yang dipilih untuk dihapus.');
        }

        // Prevent deleting your own account (avoids accidental self lockout).
        if ($actorId !== null && $ids->contains($actorId)) {
            $this->auditLogService->log(
                event: 'user.delete_blocked',
                module: 'users',
                auditable: null,
                description: 'Penghapusan akun sendiri diblokir.',
                meta: ['severity' => 'warning', 'ids' => $ids->all()],
            );

            throw new DomainException('Anda tidak dapat menghapus akun Anda sendiri.');
        }

        $users = User::query()->with('roles')->whereIn('id', $ids)->get();

        // Prevent removing the last remaining super-admin (avoids system lockout).
        $superAdminIds = $users
            ->filter(fn (User $user) => $user->hasRole('super-admin'))
            ->pluck('id');

        if ($superAdminIds->isNotEmpty()) {
            $remainingSuperAdmins = User::query()
                ->role('super-admin')
                ->whereNotIn('id', $superAdminIds)
                ->count();

            if ($remainingSuperAdmins === 0) {
                $this->auditLogService->log(
                    event: 'user.delete_blocked',
                    module: 'users',
                    auditable: null,
                    description: 'Penghapusan super-admin terakhir diblokir.',
                    meta: ['severity' => 'critical', 'ids' => $superAdminIds->all()],
                );

                throw new DomainException('Super-admin terakhir tidak dapat dihapus.');
            }
        }

        DB::transaction(function () use ($users): void {
            foreach ($users as $user) {
                $this->auditLogService->log(
                    event: 'user.deleted',
                    module: 'users',
                    auditable: $user,
                    description: 'Pengguna dihapus.',
                    before: $this->userQuery->userPayload($user, $user->roles->pluck('name')->all(), false),
                );
            }

            User::whereIn('id', $users->pluck('id'))->delete();
        });
    }
}
