<?php

namespace Tests\Unit\Services;

use App\Models\Outlet;
use App\Models\Setting;
use App\Services\NetworkPrintService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NetworkPrintServiceTest extends TestCase
{
    use RefreshDatabase;

    private NetworkPrintService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new NetworkPrintService;
    }

    public function test_defaults_to_usb_mode(): void
    {
        $this->assertSame('usb', $this->service->mode());
        $this->assertFalse($this->service->isConfigured());
    }

    public function test_network_mode_requires_host_and_port(): void
    {
        Setting::set('printer_mode', 'network');

        // network but no host → not configured
        $this->assertFalse($this->service->isConfigured());

        Setting::set('printer_host', '192.168.1.50');
        $this->assertTrue($this->service->isConfigured());
        $this->assertSame('192.168.1.50', $this->service->host());
        $this->assertSame(9100, $this->service->port());
    }

    public function test_custom_port_is_read(): void
    {
        Setting::set('printer_mode', 'network');
        Setting::set('printer_host', '10.0.0.5');
        Setting::set('printer_port', 9200);

        $this->assertSame(9200, $this->service->port());
    }

    public function test_per_outlet_setting_overrides_global(): void
    {
        $outlet = Outlet::create([
            'code' => 'TST',
            'name' => 'Test Outlet',
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);

        Setting::set('printer_mode', 'network');
        Setting::set('printer_host', '192.168.1.50');

        // outlet-specific override
        Setting::setForOutlet('printer_mode', 'usb', $outlet);

        $this->assertSame('usb', $this->service->mode($outlet));
        $this->assertSame('network', $this->service->mode());
    }

    public function test_send_throws_when_unreachable(): void
    {
        Setting::set('printer_mode', 'network');
        Setting::set('printer_host', '127.0.0.1');
        Setting::set('printer_port', 59100); // nothing listening

        $this->expectException(\RuntimeException::class);
        $this->service->send("TEST RECEIPT\n");
    }

    public function test_kick_drawer_returns_false_when_unreachable(): void
    {
        Setting::set('printer_mode', 'network');
        Setting::set('printer_host', '127.0.0.1');
        Setting::set('printer_port', 59100);

        $this->assertFalse($this->service->kickDrawer());
    }
}
