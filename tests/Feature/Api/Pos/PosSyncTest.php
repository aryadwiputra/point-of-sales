<?php

namespace Tests\Feature\Api\Pos;

class PosSyncTest extends PosApiTestCase
{
    public function test_sync_returns_expected_result_shape(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440021';

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                [
                    'client_uuid' => $uuid,
                    'items' => [
                        ['product_id' => $this->product->id, 'qty' => 2],
                    ],
                    'cash' => 50000,
                ],
            ],
        ])->assertOk()
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'results' => [
                        [
                            'client_uuid',
                            'status',
                            'transaction_id',
                            'invoice',
                            'grand_total',
                        ],
                    ],
                ],
            ])
            ->assertJsonPath('data.results.0.client_uuid', $uuid)
            ->assertJsonPath('data.results.0.status', 'synced')
            ->assertJsonPath('data.results.0.grand_total', 20000);
    }
}
