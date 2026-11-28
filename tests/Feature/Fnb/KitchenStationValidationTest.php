<?php

namespace Tests\Feature\Fnb;

use App\Models\Category;
use App\Models\KitchenStation;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenStationValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Outlet $outlet;

    private Category $category;

    private User $cook;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->outlet = Outlet::create([
            'code' => 'OUT-STATION',
            'name' => 'Outlet Station',
            'is_active' => true,
            'is_sales_enabled' => true,
        ]);

        $this->category = Category::create([
            'name' => 'Kategori Station',
            'image' => 'categories/station.jpg',
            'description' => 'Kategori station',
        ]);

        $this->product = Product::create([
            'title' => 'Produk Station',
            'sku' => 'SKU-STATION-VALID',
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/station.jpg',
            'barcode' => 'BC-STATION-VALID',
            'description' => 'Produk station',
            'tax_rate' => 0,
            'category_id' => $this->category->id,
        ]);

        $this->cook = User::factory()->create();
        $this->cook->assignRole('kitchen');
    }

    public function test_store_requires_name(): void
    {
        $this->actingAs($this->admin)
            ->post(route('kitchen.stations.store'), [])
            ->assertSessionHasErrors('name');
    }

    public function test_store_validates_relations_and_outlet(): void
    {
        $this->actingAs($this->admin)
            ->post(route('kitchen.stations.store'), [
                'outlet_id' => 999999,
                'name' => 'Station Tidak Valid',
                'category_ids' => [999999],
                'user_ids' => [999999],
                'product_ids' => [999999],
            ])
            ->assertSessionHasErrors([
                'outlet_id',
                'category_ids.0',
                'user_ids.0',
                'product_ids.0',
            ]);
    }

    public function test_update_requires_name(): void
    {
        $station = KitchenStation::create([
            'outlet_id' => $this->outlet->id,
            'name' => 'Station Update',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $this->actingAs($this->admin)
            ->patch(route('kitchen.stations.update', $station), [])
            ->assertSessionHasErrors('name');
    }

    public function test_station_name_must_be_unique_within_outlet(): void
    {
        KitchenStation::create([
            'outlet_id' => $this->outlet->id,
            'name' => 'Hot Kitchen',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $this->actingAs($this->admin)
            ->post(route('kitchen.stations.store'), [
                'outlet_id' => $this->outlet->id,
                'name' => 'Hot Kitchen',
            ])
            ->assertSessionHasErrors('name');
    }

    public function test_store_accepts_valid_station_payload(): void
    {
        $this->actingAs($this->admin)
            ->post(route('kitchen.stations.store'), [
                'outlet_id' => $this->outlet->id,
                'name' => 'Cold Kitchen',
                'sort_order' => 2,
                'is_active' => true,
                'category_ids' => [$this->category->id],
                'user_ids' => [$this->cook->id],
                'product_ids' => [$this->product->id],
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('kitchen_stations', [
            'outlet_id' => $this->outlet->id,
            'name' => 'Cold Kitchen',
        ]);
    }
}
