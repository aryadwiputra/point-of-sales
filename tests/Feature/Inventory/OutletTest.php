<?php

namespace Tests\Feature\Inventory;

use App\Models\Outlet;
use App\Models\Setting;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OutletTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_leaves_business_locations_to_the_setup_wizard(): void
    {
        $this->seed();

        $this->assertSame(0, Outlet::count());
        $this->assertSame(0, Warehouse::count());
        $this->assertNull(Setting::get('setup_warehouse_id'));
    }
}
