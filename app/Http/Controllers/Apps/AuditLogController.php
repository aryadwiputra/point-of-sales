<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use App\Queries\AuditLogs\AuditLogQuery;
use App\Support\Appearance\Appearance;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function __construct(private readonly AuditLogQuery $auditLogQuery) {}

    public function index(Request $request): Response
    {
        $filters = [
            'user_id' => $request->input('user_id'),
            'module' => $request->input('module'),
            'event' => $request->input('event'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'search' => $request->input('search'),
        ];

        $visibleUserIds = $this->auditLogQuery->visibleUserIds($request->user());

        $auditLogs = $this->auditLogQuery->paginate($request->user(), $filters, $this->perPage());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/AuditLogs/Index'), [
            'auditLogs' => $auditLogs,
            'filters' => $filters,
            'users' => User::query()
                ->when($visibleUserIds !== null, fn (Builder $query) => $query->whereIn('id', $visibleUserIds))
                ->select('id', 'name')->orderBy('name')->get(),
            'modules' => AuditLog::query()
                ->when($visibleUserIds !== null, fn (Builder $query) => $query->whereIn('user_id', $visibleUserIds))
                ->select('module')->distinct()->orderBy('module')->pluck('module'),
            'events' => AuditLog::query()
                ->when($visibleUserIds !== null, fn (Builder $query) => $query->whereIn('user_id', $visibleUserIds))
                ->select('event')->distinct()->orderBy('event')->pluck('event'),
        ]);
    }

    public function show(AuditLog $auditLog): Response
    {
        $visibleUserIds = $this->auditLogQuery->visibleUserIds(request()->user());
        abort_if($visibleUserIds !== null && ! in_array($auditLog->user_id, $visibleUserIds, true), 404);

        $auditLog->load('user:id,name,email');

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/AuditLogs/Show'), [
            'auditLog' => [
                ...$this->auditLogQuery->transformSummary($auditLog),
                'auditable_type' => $auditLog->auditable_type,
                'auditable_id' => $auditLog->auditable_id,
                'before' => $auditLog->before,
                'after' => $auditLog->after,
                'meta' => $auditLog->meta,
                'ip_address' => $auditLog->ip_address,
                'user_agent' => $auditLog->user_agent,
            ],
        ]);
    }
}
