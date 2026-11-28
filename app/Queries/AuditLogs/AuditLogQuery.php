<?php

namespace App\Queries\AuditLogs;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\OutletAccessService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class AuditLogQuery
{
    public function __construct(
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $visibleUserIds = $this->visibleUserIds($user);

        $auditLogs = AuditLog::query()
            ->with('user:id,name,email')
            ->when($visibleUserIds !== null, fn (Builder $query) => $query->whereIn('user_id', $visibleUserIds))
            ->when($filters['user_id'], fn (Builder $query, $userId) => $query->where('user_id', $userId))
            ->when($filters['module'], fn (Builder $query, $module) => $query->where('module', $module))
            ->when($filters['event'], fn (Builder $query, $event) => $query->where('event', $event))
            ->when($filters['date_from'], fn (Builder $query, $date) => $query->whereDate('created_at', '>=', $date))
            ->when($filters['date_to'], fn (Builder $query, $date) => $query->whereDate('created_at', '<=', $date))
            ->when($filters['search'], function (Builder $query, $search) {
                $query->where(function (Builder $builder) use ($search) {
                    $builder
                        ->where('target_label', 'like', '%'.$search.'%')
                        ->orWhere('description', 'like', '%'.$search.'%');
                });
            })
            ->latest('created_at')
            ->paginate($perPage)
            ->withQueryString();

        $auditLogs->through(fn (AuditLog $log) => $this->transformSummary($log));

        return $auditLogs;
    }

    /**
     * @return array<int>|null Null means unrestricted (super-admin).
     */
    public function visibleUserIds(User $user): ?array
    {
        if ($user->isSuperAdmin()) {
            return null;
        }

        $outletIds = $this->outletAccessService->accessibleOutlets($user)->pluck('id')->all();

        $userIds = $outletIds === []
            ? collect()
            : DB::table('user_outlets')->whereIn('outlet_id', $outletIds)->pluck('user_id');

        return $userIds->push($user->id)->unique()->values()->all();
    }

    public function transformSummary(AuditLog $log): array
    {
        return [
            'id' => $log->id,
            'event' => $log->event,
            'module' => $log->module,
            'target_label' => $log->target_label,
            'description' => $log->description,
            'created_at' => optional($log->created_at)?->toISOString(),
            'user' => $log->user ? [
                'id' => $log->user->id,
                'name' => $log->user->name,
                'email' => $log->user->email,
            ] : null,
        ];
    }
}
