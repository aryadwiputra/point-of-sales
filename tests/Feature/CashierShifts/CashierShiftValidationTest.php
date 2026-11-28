<?php

namespace Tests\Feature\CashierShifts;

use App\Models\CashierShift;
use App\Models\ShiftCashMovement;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class CashierShiftValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    private CashierShift $shift;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['cashier-shifts-access', 'cashier-shifts-open', 'cashier-shifts-close'] as $name) {
            Permission::firstOrCreate(['name' => $name]);
        }

        $this->cashier = User::factory()->create();
        $this->cashier->givePermissionTo(['cashier-shifts-access', 'cashier-shifts-open', 'cashier-shifts-close']);
        $this->cashier->markEmailAsVerified();

        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Utama',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->shift = app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            100000,
            null,
            $warehouse->id
        );
    }

    public function test_web_cash_movement_requires_type_and_amount(): void
    {
        $this->actingAs($this->cashier)
            ->post(route('cashier-shifts.cash-movements.store', $this->shift), [])
            ->assertSessionHasErrors(['type', 'amount']);

        $this->assertSame(0, ShiftCashMovement::count());
    }

    public function test_web_cash_movement_rejects_invalid_values(): void
    {
        $this->actingAs($this->cashier)
            ->post(route('cashier-shifts.cash-movements.store', $this->shift), [
                'type' => 'sideways',
                'amount' => 0,
                'note' => str_repeat('a', 256),
            ])
            ->assertSessionHasErrors(['type', 'amount', 'note']);

        $this->assertSame(0, ShiftCashMovement::count());
    }

    public function test_web_open_shift_requires_opening_cash(): void
    {
        $this->actingAs($this->cashier)
            ->post(route('cashier-shifts.store'), [])
            ->assertSessionHasErrors('opening_cash');
    }

    public function test_web_close_shift_requires_actual_cash(): void
    {
        $this->actingAs($this->cashier)
            ->post(route('cashier-shifts.close', $this->shift), [])
            ->assertSessionHasErrors('actual_cash');
    }

    public function test_api_cash_movement_requires_type_and_amount(): void
    {
        Sanctum::actingAs($this->cashier, ['*']);

        $this->postJson("/api/v1/cashier-shifts/{$this->shift->id}/cash-movements", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['type', 'amount']);

        $this->assertSame(0, ShiftCashMovement::count());
    }

    public function test_api_cash_movement_rejects_invalid_values(): void
    {
        Sanctum::actingAs($this->cashier, ['*']);

        $this->postJson("/api/v1/cashier-shifts/{$this->shift->id}/cash-movements", [
            'type' => 'sideways',
            'amount' => 0,
            'note' => str_repeat('a', 256),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['type', 'amount', 'note']);

        $this->assertSame(0, ShiftCashMovement::count());
    }

    public function test_api_open_shift_requires_opening_cash(): void
    {
        Sanctum::actingAs($this->cashier, ['*']);

        $this->postJson('/api/v1/cashier-shifts', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('opening_cash');
    }

    public function test_api_close_shift_requires_actual_cash(): void
    {
        Sanctum::actingAs($this->cashier, ['*']);

        $this->postJson('/api/v1/auth/confirm-password', ['password' => 'password'])->assertOk();

        $this->postJson("/api/v1/cashier-shifts/{$this->shift->id}/close", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('actual_cash');
    }
}
