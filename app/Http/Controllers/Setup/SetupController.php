<?php

namespace App\Http\Controllers\Setup;

use App\Http\Controllers\Controller;
use App\Http\Requests\Setup\StoreSetupRequest;
use App\Models\Category;
use App\Models\Outlet;
use App\Models\Setting;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class SetupController extends Controller
{
    public const BUSINESS_TYPES = [
        'food' => ['food', 'beverages', 'snacks', 'coffeeTea'],
        'retail' => ['general', 'electronics', 'homeSupplies', 'beauty'],
        'grocery' => ['staples', 'produce', 'meatSeafood', 'snacks'],
        'fashion' => ['clothing', 'shoes', 'bags', 'accessories'],
        'pharmacy' => ['otcMedicine', 'prescriptionMedicine', 'vitamins', 'medicalSupplies'],
        'services' => ['services', 'products', 'packages'],
    ];

    public function index(): Response
    {
        $primaryWarehouse = Warehouse::find(Setting::get('setup_warehouse_id'));

        return Inertia::render('Setup/Wizard', [
            'businessTypes' => array_map(
                fn (string $key, array $categories) => ['key' => $key, 'categories' => $categories],
                array_keys(self::BUSINESS_TYPES),
                self::BUSINESS_TYPES,
            ),
            'primaryWarehouse' => $primaryWarehouse?->only(['id', 'code', 'name']),
        ]);
    }

    public function store(StoreSetupRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['user_name'],
                'email' => $validated['user_email'],
                'password' => Hash::make($validated['password']),
            ]);
            $user->assignRole('super-admin');
            $user->markEmailAsVerified();

            $pusat = Outlet::firstOrCreate(
                ['code' => 'PUSAT'],
                [
                    'name' => 'Gudang Pusat',
                    'is_active' => true,
                    'is_sales_enabled' => false,
                ],
            );
            $pusat->update(['is_active' => true, 'is_sales_enabled' => false]);

            if (! empty($validated['warehouse_id'])) {
                Warehouse::where('id', $validated['warehouse_id'])->update([
                    'code' => $validated['warehouse_code'],
                    'name' => $validated['warehouse_name'],
                    'outlet_id' => $pusat->id,
                    'type' => 'main',
                    'is_active' => true,
                ]);
                Setting::set('setup_warehouse_id', $validated['warehouse_id']);
            } else {
                $warehouse = Warehouse::create([
                    'outlet_id' => $pusat->id,
                    'code' => $validated['warehouse_code'],
                    'name' => $validated['warehouse_name'],
                    'type' => 'main',
                    'is_active' => true,
                    'sort_order' => 0,
                ]);
                Setting::set('setup_warehouse_id', $warehouse->id);
            }

            $user->outlets()->syncWithoutDetaching([
                $pusat->id => ['is_default' => true],
            ]);

            foreach ($validated['branches'] as $i => $branch) {
                $branchOutlet = Outlet::create([
                    'code' => strtoupper($branch['outlet_code']),
                    'name' => $branch['outlet_name'],
                    'is_active' => true,
                    'is_sales_enabled' => true,
                    'address' => $branch['address'] ?? null,
                    'phone' => $branch['phone'] ?? null,
                ]);

                Warehouse::create([
                    'outlet_id' => $branchOutlet->id,
                    'code' => strtoupper($branch['warehouse_code']),
                    'name' => $branch['warehouse_name'],
                    'type' => 'branch',
                    'is_active' => true,
                    'sort_order' => $i + 1,
                ]);

                $user->outlets()->syncWithoutDetaching([
                    $branchOutlet->id => ['is_default' => false],
                ]);
            }

            foreach (array_unique($validated['categories']) as $name) {
                Category::create(['name' => $name]);
            }

            foreach ([
                'store_name' => $validated['store_name'],
                'store_address' => $validated['store_address'] ?? '',
                'store_phone' => $validated['store_phone'] ?? '',
                'store_email' => $validated['store_email'] ?? '',
                'store_business_type' => $validated['business_type'],
            ] as $key => $value) {
                Setting::set($key, $value);
            }
            Setting::set('app_setup_completed', true, 'Penanda wizard setup awal sudah diselesaikan');
        });

        if ($request->file('store_logo')) {
            $path = $request->file('store_logo')->store('store', 'public');
            Setting::set('store_logo', $path, 'Logo toko');
        }

        // Halaman login membaca flash `status` (lihat AuthenticatedSessionController),
        // bukan `success` — pakai `status` agar konfirmasi setup terlihat.
        return redirect()->route('login')->with('status', __('setup.completed'));
    }
}
