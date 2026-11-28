<?php

namespace Tests\Feature\Kitchen;

use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private KitchenTicketItem $item;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $outlet = Outlet::create(['code' => 'OUT-VALID', 'name' => 'Outlet Validasi', 'is_active' => true, 'is_sales_enabled' => true]);
        $station = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        $ticket = KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'outlet_id' => $outlet->id,
            'order_type' => 'dine_in',
            'status' => KitchenTicket::STATUS_OPEN,
            'placed_at' => now(),
        ]);

        $this->item = KitchenTicketItem::create([
            'kitchen_ticket_id' => $ticket->id,
            'product_name' => 'Nasi Goreng',
            'qty' => 1,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);
    }

    public function test_item_status_requires_valid_status(): void
    {
        $this->actingAs($this->admin)
            ->patchJson(route('kitchen.items.status', $this->item), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->actingAs($this->admin)
            ->patchJson(route('kitchen.items.status', $this->item), ['status' => 'plating'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_settings_requires_boolean_enabled(): void
    {
        $this->actingAs($this->admin)
            ->post(route('kitchen.settings'), [])
            ->assertSessionHasErrors('enabled');

        $this->actingAs($this->admin)
            ->post(route('kitchen.settings'), ['enabled' => 'maybe'])
            ->assertSessionHasErrors('enabled');
    }
}
