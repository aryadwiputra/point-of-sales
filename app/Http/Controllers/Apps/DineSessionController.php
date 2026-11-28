<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\DineSession\MergeDineSessionRequest;
use App\Http\Requests\DineSession\MoveDineSessionRequest;
use App\Http\Requests\DineSession\OpenDineSessionRequest;
use App\Models\DineBill;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Services\DineBillService;
use App\Services\DineSessionService;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class DineSessionController extends Controller
{
    public function __construct(
        protected readonly DineSessionService $sessions,
        protected readonly DineBillService $bills,
        protected readonly OutletAccessService $outletAccess,
    ) {}

    public function open(OpenDineSessionRequest $request, DiningTable $dineTable)
    {
        $validated = $request->validated();

        $session = $this->sessions->open(
            $dineTable,
            $validated['guest_count'] ?? null,
            $validated['notes'] ?? null,
            $request->user()->id,
        );
        $this->bills->createNextBill($session, $request->user()->id);

        return back()->with('success', 'Meja berhasil dibuka.');
    }

    public function close(Request $request, DineSession $dineSession)
    {
        $this->ensureSessionOutlet($request, $dineSession);

        foreach ($dineSession->bills()->where('status', DineBill::STATUS_OPEN)->get() as $bill) {
            $this->bills->voidIfEmpty($bill);
        }

        $this->sessions->close($dineSession);

        return back()->with('success', 'Sesi meja ditutup.');
    }

    public function move(MoveDineSessionRequest $request, DineSession $dineSession)
    {
        $validated = $request->validated();
        $target = DiningTable::findOrFail($validated['dine_table_id']);
        $this->ensureTableOutlet($request, $target);
        $this->sessions->move($dineSession, $target);

        return back()->with('success', 'Sesi dipindahkan ke meja tujuan.');
    }

    public function merge(MergeDineSessionRequest $request, DineSession $dineSession)
    {
        $validated = $request->validated();
        $target = DineSession::findOrFail($validated['target_session_id']);
        $this->ensureSessionOutlet($request, $target);
        $this->sessions->merge($dineSession, $target, $request->user()->id);

        return back()->with('success', 'Sesi berhasil digabung.');
    }

    protected function ensureTableOutlet(Request $request, DiningTable $table): void
    {
        abort_unless(Gate::forUser($request->user())->allows('view', $table), 404);
    }

    protected function ensureSessionOutlet(Request $request, DineSession $session): void
    {
        abort_unless(Gate::forUser($request->user())->allows('view', $session), 404);
    }
}
