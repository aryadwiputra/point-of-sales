<?php

namespace Tests\Feature\Transactions;

use App\Models\Category;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
        $this->actingAs($this->cashier);

        $category = Category::create([
            'name' => 'Kategori Validasi',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori validasi',
        ]);

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->category = $category;

        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            100000,
            null,
            $warehouse->id
        );
    }

    public function test_pricing_preview_rejects_invalid_customer_and_discount(): void
    {
        $this->postJson(route('transactions.pricing-preview'), [
            'customer_id' => 999999,
            'discount' => -1,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'discount']);
    }

    public function test_add_to_cart_requires_product_and_qty(): void
    {
        $this->from(route('transactions.index'))
            ->post(route('transactions.addToCart'), [])
            ->assertSessionHasErrors(['product_id', 'qty']);
    }

    public function test_update_cart_requires_positive_integer_qty(): void
    {
        $this->from(route('transactions.index'))
            ->patch(route('transactions.updateCart', 1), ['qty' => 0])
            ->assertSessionHasErrors('qty');
    }

    public function test_hold_cart_rejects_overlong_label(): void
    {
        $this->from(route('transactions.index'))
            ->post(route('transactions.hold'), ['label' => str_repeat('a', 51)])
            ->assertSessionHasErrors('label');
    }
}
