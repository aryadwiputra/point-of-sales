<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\CashierShift\CloseCashierShiftRequest;
use App\Http\Requests\CashierShift\ConfirmPasswordForForceCloseRequest;
use App\Http\Requests\CashierShift\StoreCashierShiftRequest;
use App\Http\Requests\CashierShift\StoreCashMovementRequest;
use App\Models\CashierShift;
use App\Models\Warehouse;
use App\Queries\CashierShifts\CashierShiftQuery;
use App\Services\AuditLogService;
use App\Services\CashierShiftService;
use App\Services\OutletAccessService;
use App\Services\ThermalPrintService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CashierShiftController extends Controller
{
    public function __construct(
        protected readonly CashierShiftService $cashierShiftService,
        protected readonly AuditLogService $auditLogService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly CashierShiftQuery $cashierShiftQuery
    ) {}

    public function index(Request $request): Response
    {
        $filters = [
            'cashier_id' => $request->input('cashier_id'),
            'status' => $request->input('status'),
            'opened_from' => $request->input('opened_from'),
            'opened_to' => $request->input('opened_to'),
        ];

        $shifts = $this->cashierShiftQuery->paginate($request->user(), $filters, $this->perPage());

        $activeShift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $cashiers = $this->cashierShiftQuery->visibleCashiers($request->user());

        $warehouses = $this->outletAccessService->salesWarehousesFor($request->user());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CashierShifts/Index'), [
            'shifts' => $shifts,
            'filters' => $filters,
            'cashiers' => $cashiers,
            'activeShift' => $activeShift ? $this->cashierShiftQuery->transform($activeShift) : null,
            'warehouses' => $warehouses,
            'canForceClose' => $request->user()->isSuperAdmin() || $request->user()->can('cashier-shifts-force-close'),
        ]);
    }

    public function show(Request $request, CashierShift $cashierShift): Response
    {
        $cashierShift = $this->cashierShiftQuery->resolveVisible($request->user(), $cashierShift);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/CashierShifts/Show'), [
            'cashierShift' => $this->cashierShiftQuery->transform($cashierShift),
            'canForceClose' => $request->user()->isSuperAdmin() || $request->user()->can('cashier-shifts-force-close'),
        ]);
    }

    public function store(StoreCashierShiftRequest $request): RedirectResponse
    {
        $warehouse = $request->validated('warehouse_id')
            ? Warehouse::find($request->validated('warehouse_id'))
            : $this->outletAccessService->salesWarehousesFor($request->user())->first();

        abort_unless($this->outletAccessService->canSellAtWarehouse($request->user(), $warehouse), 403);

        $shift = $this->cashierShiftService->openShift(
            cashier: $request->user(),
            actor: $request->user(),
            openingCash: (int) $request->validated('opening_cash'),
            notes: $request->validated('notes'),
            warehouseId: $warehouse?->id,
        );

        $this->auditLogService->log(
            event: 'cashier_shift.opened',
            module: 'cashier_shifts',
            auditable: $shift,
            description: 'Shift kasir dibuka.',
            after: $this->cashierShiftQuery->auditPayload($shift),
            meta: [
                'cashier_id' => $shift->user_id,
                'opened_by' => $shift->opened_by,
            ],
        );

        $target = $request->input('redirect_to') === 'transactions'
            ? route('transactions.index')
            : route('cashier-shifts.show', $shift);

        return redirect($target)->with('success', 'Shift kasir berhasil dibuka.');
    }

    public function close(CloseCashierShiftRequest $request, CashierShift $cashierShift, ConfirmPasswordForForceCloseRequest $confirmPasswordRequest): RedirectResponse
    {
        $cashierShift = $this->cashierShiftQuery->resolveVisible($request->user(), $cashierShift);
        $before = $this->cashierShiftQuery->auditPayload($cashierShift);
        $forceClose = $cashierShift->user_id !== $request->user()->id;

        abort_unless(Gate::forUser($request->user())->allows('close', $cashierShift), 403);

        if ($forceClose && ! $confirmPasswordRequest->recentlyConfirmed()) {
            $request->session()->put('url.intended', $request->headers->get('referer') ?: route('cashier-shifts.show', $cashierShift));
            $request->session()->put('security.step_up_context', [
                'route' => $request->route()?->getName(),
                'method' => $request->method(),
                'intended' => $request->headers->get('referer') ?: route('cashier-shifts.show', $cashierShift),
                'target' => $cashierShift->id,
            ]);

            $this->auditLogService->log(
                event: 'security.privileged_action_challenged',
                module: 'security',
                auditable: $cashierShift,
                description: 'Force close shift memerlukan konfirmasi password ulang.',
                meta: [
                    'severity' => 'high',
                    'route' => $request->route()?->getName(),
                ],
            );

            return redirect()->route('password.confirm');
        }

        $closedShift = $this->cashierShiftService->closeShift(
            shift: $cashierShift,
            actor: $request->user(),
            actualCash: (int) $request->validated('actual_cash'),
            closeNotes: $request->validated('close_notes'),
            forceClose: $forceClose,
        );

        $this->auditLogService->log(
            event: $forceClose ? 'cashier_shift.force_closed' : 'cashier_shift.closed',
            module: 'cashier_shifts',
            auditable: $closedShift,
            description: $forceClose ? 'Shift kasir ditutup paksa.' : 'Shift kasir ditutup.',
            before: $before,
            after: $this->cashierShiftQuery->auditPayload($closedShift),
            meta: [
                'cashier_id' => $closedShift->user_id,
                'closed_by' => $closedShift->closed_by,
            ],
        );

        return to_route('cashier-shifts.show', $closedShift)->with('success', 'Shift kasir berhasil ditutup.');
    }

    public function storeCashMovement(StoreCashMovementRequest $request, CashierShift $cashierShift): RedirectResponse
    {
        $cashierShift = $this->cashierShiftQuery->resolveVisible($request->user(), $cashierShift);

        abort_unless(Gate::forUser($request->user())->allows('cashMovement', $cashierShift), 403);

        $validated = $request->validated();

        $this->cashierShiftService->recordCashMovement(
            shift: $cashierShift,
            actor: $request->user(),
            type: $validated['type'],
            amount: (int) $validated['amount'],
            note: $validated['note'] ?? null,
        );

        return back()->with('success', 'Pergerakan kas berhasil dicatat.');
    }

    public function printReport(Request $request, CashierShift $cashierShift, string $type = 'X')
    {
        abort_unless(in_array(strtoupper($type), ['X', 'Z'], true), 404);

        $cashierShift = $this->cashierShiftQuery->resolveVisible($request->user(), $cashierShift);

        $service = app(ThermalPrintService::class);
        $html = $service->generateShiftReportHtml($cashierShift, strtoupper($type));

        return response($html)->header('Content-Type', 'text/html; charset=utf-8');
    }
}
