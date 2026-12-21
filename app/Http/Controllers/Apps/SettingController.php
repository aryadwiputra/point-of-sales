<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\SendWhatsappTestRequest;
use App\Http\Requests\Settings\UpdateCourierSettingsRequest;
use App\Http\Requests\Settings\UpdateLoyaltySettingsRequest;
use App\Http\Requests\Settings\UpdatePrinterSettingsRequest;
use App\Http\Requests\Settings\UpdateSalesTargetRequest;
use App\Http\Requests\Settings\UpdateStoreProfileRequest;
use App\Http\Requests\Settings\UpdateWhatsappSettingsRequest;
use App\Models\Setting;
use App\Services\AuditLogService;
use App\Services\LoyaltyService;
use App\Services\OutletAccessService;
use App\Services\WhatsAppService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class SettingController extends Controller
{
    public function __construct(
        protected readonly AuditLogService $auditLogService,
        protected readonly LoyaltyService $loyaltyService,
        protected readonly WhatsAppService $whatsAppService,
        protected readonly OutletAccessService $outletAccessService
    ) {}

    /**
     * Show the target settings page
     */
    public function target()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $settings = [
            'monthly_sales_target' => Setting::getForOutlet('monthly_sales_target', $outlet, 0),
        ];

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Target'), [
            'settings' => $settings,
        ]);
    }

    /**
     * Update target settings
     */
    public function updateTarget(UpdateSalesTargetRequest $request)
    {
        $validated = $request->validated();

        Setting::setForOutlet(
            'monthly_sales_target',
            $validated['monthly_sales_target'],
            $this->outletAccessService->activeOutlet($request),
            'Target penjualan bulanan'
        );

        return back()->with('success', 'Target berhasil disimpan');
    }

    /**
     * Store profile settings page
     */
    public function storeProfile()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $settings = [
            'store_name' => Setting::getForOutlet('store_name', $outlet, ''),
            'store_logo' => Setting::getForOutlet('store_logo', $outlet, ''),
            'store_address' => Setting::getForOutlet('store_address', $outlet, ''),
            'store_phone' => Setting::getForOutlet('store_phone', $outlet, ''),
            'store_email' => Setting::getForOutlet('store_email', $outlet, ''),
            'store_website' => Setting::getForOutlet('store_website', $outlet, ''),
            'store_city' => Setting::getForOutlet('store_city', $outlet, ''),
            'store_npwp' => Setting::get('store_npwp', ''),
            'store_nib' => Setting::get('store_nib', ''),
            'tax_default_rate' => Setting::get('tax_default_rate', '11.00'),
        ];

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Store'), [
            'settings' => $settings,
        ]);
    }

    /**
     * Update store profile settings
     */
    public function updateStoreProfile(UpdateStoreProfileRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        $before = [
            'store_name' => Setting::getForOutlet('store_name', $outlet, ''),
            'store_address' => Setting::getForOutlet('store_address', $outlet, ''),
            'store_phone' => Setting::getForOutlet('store_phone', $outlet, ''),
            'store_email' => Setting::getForOutlet('store_email', $outlet, ''),
            'store_website' => Setting::getForOutlet('store_website', $outlet, ''),
            'store_city' => Setting::getForOutlet('store_city', $outlet, ''),
            'store_logo_changed' => false,
        ];

        $logoPath = Setting::getForOutlet('store_logo', $outlet);
        $logoChanged = false;

        if ($request->file('store_logo')) {
            if ($logoPath) {
                Storage::disk('public')->delete($logoPath);
            }
            $logoPath = $request->file('store_logo')->store('store', 'public');
            $logoChanged = true;
        }

        Setting::setForOutlet('store_name', $validated['store_name'], $outlet, 'Nama toko');
        Setting::setForOutlet('store_address', $validated['store_address'], $outlet, 'Alamat toko');
        Setting::setForOutlet('store_phone', $validated['store_phone'] ?? null, $outlet, 'Telepon toko');
        Setting::setForOutlet('store_email', $validated['store_email'] ?? null, $outlet, 'Email toko');
        Setting::setForOutlet('store_website', $validated['store_website'] ?? null, $outlet, 'Website toko');
        Setting::setForOutlet('store_city', $validated['store_city'] ?? null, $outlet, 'Kota/Kabupaten toko');
        Setting::setForOutlet('store_logo', $logoPath, $outlet, 'Logo toko');
        Setting::set('store_npwp', $validated['store_npwp'] ?? null, 'NPWP Toko');
        Setting::set('store_nib', $validated['store_nib'] ?? null, 'NIB Toko');
        Setting::set('tax_default_rate', $validated['tax_default_rate'] ?? null, 'Default tarif PPN (%)');

        $this->auditLogService->log(
            event: 'store.setting.updated',
            module: 'store_settings',
            auditable: ['target_label' => 'Store Profile'],
            description: 'Profil toko diperbarui.',
            before: $before,
            after: [
                'store_name' => $validated['store_name'],
                'store_address' => $validated['store_address'],
                'store_phone' => $validated['store_phone'] ?? null,
                'store_email' => $validated['store_email'] ?? null,
                'store_website' => $validated['store_website'] ?? null,
                'store_city' => $validated['store_city'] ?? null,
                'store_logo_changed' => $logoChanged,
                'store_npwp' => ($validated['store_npwp'] ?? null) ? '***' : null,
                'tax_default_rate' => $validated['tax_default_rate'] ?? null,
            ],
        );

        return back()->with('success', 'Profil toko berhasil diperbarui');
    }

    public function printer()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Printer'), [
            'settings' => [
                'printer_auto_print' => Setting::getBoolForOutlet('printer_auto_print', $outlet, false),
                'printer_paper_size' => Setting::getForOutlet('printer_paper_size', $outlet, '80mm'),
                'printer_mode' => Setting::getForOutlet('printer_mode', $outlet, 'usb'),
                'printer_host' => Setting::getForOutlet('printer_host', $outlet),
                'printer_port' => (int) Setting::getForOutlet('printer_port', $outlet, 9100),
            ],
        ]);
    }

    public function updatePrinter(UpdatePrinterSettingsRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        Setting::setForOutlet('printer_auto_print', ! empty($validated['printer_auto_print']) ? '1' : '0', $outlet, 'Auto-print receipt setelah transaksi');
        Setting::setForOutlet('printer_paper_size', $validated['printer_paper_size'], $outlet, 'Ukuran kertas printer thermal');
        Setting::setForOutlet('printer_mode', $validated['printer_mode'], $outlet, 'Mode printer: usb (WebUSB) atau network (TCP/IP)');

        if ($validated['printer_mode'] === 'network') {
            Setting::setForOutlet('printer_host', $validated['printer_host'], $outlet, 'Host/IP printer jaringan');
            Setting::setForOutlet('printer_port', $validated['printer_port'] ?? 9100, $outlet, 'Port printer jaringan (default 9100)');
        }

        return back()->with('success', 'Pengaturan printer disimpan.');
    }

    public function courier()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Courier'), [
            'settings' => [
                'courier_name' => Setting::getForOutlet('courier_name', $outlet),
                'courier_default_fee' => (int) Setting::getForOutlet('courier_default_fee', $outlet, 0),
            ],
        ]);
    }

    public function updateCourier(UpdateCourierSettingsRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        Setting::setForOutlet('courier_name', $validated['courier_name'] ?? null, $outlet, 'Nama kurir pengiriman');
        Setting::setForOutlet('courier_default_fee', $validated['courier_default_fee'] ?? 0, $outlet, 'Ongkir default saat order Diantar');

        return back()->with('success', 'Pengaturan kurir disimpan.');
    }

    public function loyalty()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Loyalty'), [
            'settings' => $this->loyaltyService->settingsPayload(),
        ]);
    }

    public function updateLoyalty(UpdateLoyaltySettingsRequest $request)
    {
        $validated = $request->validated();

        $orderedThresholds = [
            'regular' => (int) $validated['tiers']['regular'],
            'silver' => (int) $validated['tiers']['silver'],
            'gold' => (int) $validated['tiers']['gold'],
            'platinum' => (int) $validated['tiers']['platinum'],
        ];

        $before = $this->loyaltyService->settingsPayload();
        $this->loyaltyService->updateSettings([
            ...$validated,
            'tiers' => $orderedThresholds,
        ]);
        $this->loyaltyService->syncAllMemberTiers();

        $this->auditLogService->log(
            event: 'loyalty.setting.updated',
            module: 'loyalty_settings',
            auditable: ['target_label' => 'Loyalty Settings'],
            description: 'Pengaturan loyalty diperbarui.',
            before: $before,
            after: $this->loyaltyService->settingsPayload()
        );

        return back()->with('success', 'Pengaturan loyalty berhasil disimpan');
    }

    public function whatsapp()
    {
        $outlet = $this->outletAccessService->activeOutlet(request());
        $waStatus = ['connected' => false, 'phone' => null, 'qr' => null];
        if (Setting::getForOutlet('wa_service_url', $outlet)) {
            try {
                $waStatus = $this->whatsAppService->status($outlet);
            } catch (\Exception $e) {
                $waStatus['error'] = $e->getMessage();
            }
        }

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/Whatsapp'), [
            'settings' => [
                'wa_service_url' => Setting::getForOutlet('wa_service_url', $outlet, ''),
                'wa_enabled' => Setting::getBoolForOutlet('wa_enabled', $outlet, false),
                'wa_auto_reminder' => Setting::getBoolForOutlet('wa_auto_reminder', $outlet, false),
                'wa_auto_invoice' => Setting::getBoolForOutlet('wa_auto_invoice', $outlet, false),
            ],
            'waStatus' => $waStatus,
        ]);
    }

    public function updateWhatsapp(UpdateWhatsappSettingsRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);
        $validated = $request->validated();

        Setting::setForOutlet('wa_service_url', $validated['wa_service_url'] ?? '', $outlet, 'URL service WhatsApp');
        Setting::setForOutlet('wa_enabled', ($validated['wa_enabled'] ?? false) ? '1' : '0', $outlet, 'WhatsApp gateway aktif');
        Setting::setForOutlet('wa_auto_reminder', ($validated['wa_auto_reminder'] ?? false) ? '1' : '0', $outlet, 'Auto-kirim reminder via WA');
        Setting::setForOutlet('wa_auto_invoice', ($validated['wa_auto_invoice'] ?? false) ? '1' : '0', $outlet, 'Auto-kirim invoice via WA');

        return back()->with('success', 'Pengaturan WhatsApp disimpan.');
    }

    public function testWhatsapp(SendWhatsappTestRequest $request)
    {
        $outlet = $this->outletAccessService->activeOutlet($request);

        $sent = $this->whatsAppService->send(
            $request->validated('target'),
            'Test pesan dari Point of Sales — '.config('app.url'),
            $outlet
        );

        return response()->json(['status' => $sent]);
    }

    public function startWhatsapp(Request $request)
    {
        $result = $this->whatsAppService->start($this->outletAccessService->activeOutlet($request));

        return response()->json($result);
    }

    public function whatsappStatus(Request $request)
    {
        $status = $this->whatsAppService->status($this->outletAccessService->activeOutlet($request));

        return response()->json($status);
    }

    public function disconnectWhatsapp(Request $request)
    {
        $this->whatsAppService->disconnect($this->outletAccessService->activeOutlet($request));

        return response()->json(['status' => true]);
    }
}
