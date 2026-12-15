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
use Illuminate\Http\Request;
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
        return Inertia::render('Setup/Wizard', [
            'businessTypes' => array_map(
                fn (string $key, array $categories) => ['key' => $key, 'categories' => $categories],
                array_keys(self::BUSINESS_TYPES),
                self::BUSINESS_TYPES,
            ),
        ]);
    }

    public function store(StoreSetupRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $request) {
            $user = User::create([
                'name' => $validated['user_name'],
                'email' => $validated['user_email'],
                'password' => Hash::make($validated['password']),
            ]);
            $user->assignRole('super-admin');
            $user->markEmailAsVerified();

            // Toggle bahasa di wizard terjadi SEBELUM user dibuat, jadi pilihan
            // disimpan di session — teruskan ke user agar SetLocale konsisten
            // setelah login (bukan default `id`).
            $locale = $request->session()->get('locale');
            if (in_array($locale, ['id', 'en'], true)) {
                $user->update(['locale' => $locale]);
            }

            if ($validated['branch_mode'] === 'single') {
                // Single mode (UMKM rumahan): one sales outlet + its main
                // warehouse, both derived from the store name. No separate
                // PUSAT outlet/warehouse is created.
                $outlet = Outlet::create([
                    'code' => 'UTM',
                    'name' => $validated['store_name'],
                    'is_active' => true,
                    'is_sales_enabled' => true,
                    'address' => $validated['store_address'] ?? null,
                    'phone' => $validated['store_phone'] ?? null,
                ]);

                $warehouse = Warehouse::create([
                    'outlet_id' => $outlet->id,
                    'code' => 'WH-UTM',
                    'name' => 'Gudang '.$outlet->name,
                    'type' => 'main',
                    'is_active' => true,
                    'sort_order' => 0,
                ]);

                Setting::set('setup_warehouse_id', $warehouse->id);

                $user->outlets()->syncWithoutDetaching([
                    $outlet->id => ['is_default' => true],
                ]);
            } else {
                // Multi mode: central PUSAT outlet (non-sales) + main warehouse
                // derived from the store name, plus one outlet + branch
                // warehouse per branch row.
                $pusat = Outlet::updateOrCreate(
                    ['code' => 'PUSAT'],
                    [
                        'name' => $validated['store_name'],
                        'is_active' => true,
                        'is_sales_enabled' => false,
                    ],
                );

                $warehouse = Warehouse::updateOrCreate(
                    ['code' => 'PUSAT'],
                    [
                        'outlet_id' => $pusat->id,
                        'name' => $pusat->name,
                        'type' => 'main',
                        'is_active' => true,
                        'sort_order' => 0,
                    ],
                );
                Setting::set('setup_warehouse_id', $warehouse->id);

                $user->outlets()->syncWithoutDetaching([
                    $pusat->id => ['is_default' => true],
                ]);

                foreach ($validated['branches'] as $i => $branch) {
                    $branchOutlet = Outlet::create([
                        'code' => strtoupper($branch['outlet_code']),
                        'name' => $branch['outlet_name'],
                        'is_active' => true,
                        // Default true: cabang baru memang untuk jualan; uncheck bila
                        // ingin cabang yang hanya berfungsi sebagai gudang/dapur.
                        'is_sales_enabled' => $branch['sales_enabled'] ?? true,
                        'address' => $branch['address'] ?? null,
                        'phone' => $branch['phone'] ?? null,
                    ]);

                    Warehouse::create([
                        'outlet_id' => $branchOutlet->id,
                        'code' => strtoupper($branch['warehouse_code'] ?? 'WH-'.$branchOutlet->code),
                        'name' => $branch['warehouse_name'] ?? 'Gudang '.$branchOutlet->name,
                        'type' => 'branch',
                        'is_active' => true,
                        'sort_order' => $i + 1,
                    ]);

                    $user->outlets()->syncWithoutDetaching([
                        $branchOutlet->id => ['is_default' => false],
                    ]);
                }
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

    /**
     * Simpan pilihan bahasa wizard ke user + session + cookie, agar SetLocale
     * tidak jatuh ke default `id` saat user masuk ke dashboard.
     */
    public function setLocale(Request $request)
    {
        $locale = $request->validate(['locale' => 'required|string|in:id,en'])['locale'];

        $request->session()->put('locale', $locale);

        $admin = User::query()->first();
        if ($admin) {
            $admin->update(['locale' => $locale]);
        }

        // Samakan dengan LanguageController: cookie server-side agar pilihan
        // bahasa bertahan lintas request, bukan hanya document.cookie client-side.
        cookie()->queue('locale', $locale, 60 * 60 * 24 * 365);

        return response()->json(['locale' => $locale]);
    }
}
