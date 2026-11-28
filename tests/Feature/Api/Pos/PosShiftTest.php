<?php

namespace Tests\Feature\Api\Pos;

class PosShiftTest extends PosApiTestCase
{
    public function test_shift_open_returns_expected_shape(): void
    {
        $this->postJson('/api/v1/pos/shift/open', [
            'opening_cash' => 100000,
            'warehouse_id' => $this->warehouse->id,
        ])->assertCreated()
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'id',
                    'user_id',
                    'warehouse' => ['id', 'code', 'name'],
                    'opening_cash',
                    'closing_cash',
                    'expected_cash',
                    'cash_difference',
                    'status',
                    'opened_at',
                    'closed_at',
                    'notes',
                ],
            ])
            ->assertJsonPath('data.status', 'open');
    }

    public function test_shift_close_returns_expected_shape(): void
    {
        $this->openShift();

        $this->postJson('/api/v1/pos/shift/close', [
            'closing_cash' => 100000,
            'notes' => 'Tutup shift',
        ])->assertOk()
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'id',
                    'user_id',
                    'warehouse' => ['id', 'code', 'name'],
                    'opening_cash',
                    'closing_cash',
                    'expected_cash',
                    'cash_difference',
                    'status',
                    'opened_at',
                    'closed_at',
                    'notes',
                ],
            ])
            ->assertJsonPath('data.status', 'closed');
    }
}
