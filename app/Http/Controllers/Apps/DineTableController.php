<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\DineTable\SaveDineTableRequest;
use App\Models\BankAccount;
use App\Models\Customer;
use App\Models\DineArea;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\PaymentSetting;
use App\Queries\Dine\DineTableQuery;
use App\Services\DineSessionService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class DineTableController extends Controller
{
    public function __construct(
        protected readonly DineTableQuery $dineTableQuery,
        protected readonly DineSessionService $sessions,
    ) {}

    public function index(Request $request)
    {
        $outlet = $this->dineTableQuery->activeOutlet($request);
        $query = DiningTable::with('area')->whereHas('area', function ($query) use ($outlet) {
            $query->whereNull('outlet_id');
            if ($outlet) {
                $query->orWhere('outlet_id', $outlet->id);
            }
        });

        if ($request->filled('area_id')) {
            $query->where('dine_area_id', $request->area_id);
        }

        if ($request->input('is_active') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->input('is_active') === 'inactive') {
            $query->where('is_active', false);
        }

        if ($request->input('occupancy') === 'available') {
            $query->whereDoesntHave('sessions', fn ($session) => $session->where('status', DineSession::STATUS_OPEN));
        } elseif ($request->input('occupancy') === 'occupied') {
            $query->whereHas('sessions', fn ($session) => $session->where('status', DineSession::STATUS_OPEN));
        }

        $tables = $query->orderBy('dine_area_id')->orderBy('sort_order')->get();
        $occupancy = $this->sessions->occupancyForTables($tables);

        $tables->each(function (DiningTable $table) use ($occupancy) {
            $table->setAttribute('occupancy', $occupancy[$table->id] ?? null);
        });

        $sessions = DineSession::with([
            'table:id,name',
            'bills.items.product:id,title',
            'bills.items.modifiers',
            'bills.items.voidedBy:id,name',
        ])
            ->whereIn('dine_table_id', $tables->pluck('id'))
            ->where('status', DineSession::STATUS_OPEN)
            ->get();

        $areas = DineArea::whereNull('outlet_id')
            ->when($outlet, fn ($query) => $query->orWhere('outlet_id', $outlet->id))
            ->orderBy('sort_order')
            ->get();

        $paymentSetting = PaymentSetting::forOutlet($outlet);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/DineIn/Tables/Index'), [
            'tables' => $tables,
            'areas' => $areas,
            'sessions' => $sessions,
            'customers' => Customer::with([
                'vouchers' => fn ($query) => $query->where('is_active', true)->where('is_used', false),
            ])->orderBy('name')->get(),
            'paymentGateways' => $paymentSetting?->enabledGateways($outlet) ?? [],
            'defaultPaymentGateway' => $paymentSetting?->default_gateway ?? 'cash',
            'bankAccounts' => BankAccount::active()->forOutlet($outlet)->ordered()->get(),
            'filters' => [
                'area_id' => $request->area_id,
                'is_active' => $request->input('is_active', 'all'),
                'occupancy' => $request->input('occupancy', 'all'),
            ],
        ]);
    }

    public function store(SaveDineTableRequest $request)
    {
        $validated = $request->validated();

        $validated['token'] = (string) Str::uuid();
        $this->dineTableQuery->validateAreaAccess($validated['dine_area_id'] ?? null, $request);

        DiningTable::create($validated);

        return back()->with('success', 'Meja berhasil ditambahkan.');
    }

    public function update(SaveDineTableRequest $request, DiningTable $dineTable)
    {
        $validated = $request->validated();
        $this->dineTableQuery->validateAreaAccess($validated['dine_area_id'] ?? null, $request);

        $dineTable->update($validated);

        return back()->with('success', 'Meja berhasil diperbarui.');
    }

    public function destroy(DiningTable $dineTable)
    {
        abort_unless($this->dineTableQuery->ownsTable(request()->user(), $dineTable), 404);

        if ($dineTable->sessions()->exists()) {
            return back()->with('error', 'Meja memiliki riwayat sesi dan tidak dapat dihapus.');
        }

        $dineTable->delete();

        return back()->with('success', 'Meja berhasil dihapus.');
    }

    public function qr(DiningTable $dineTable)
    {
        abort_unless($this->dineTableQuery->ownsTable(request()->user(), $dineTable), 404);
        $url = config('app.url').'/dine/'.$dineTable->token;

        $png = QrCode::format('png')
            ->size(300)
            ->margin(2)
            ->generate($url);

        return response($png, 200, [
            'Content-Type' => 'image/png',
            'Content-Disposition' => 'inline; filename="qr-'.$dineTable->id.'.png"',
        ]);
    }
}
