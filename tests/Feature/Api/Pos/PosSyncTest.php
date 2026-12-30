<?php

namespace Tests\Feature\Api\Pos;

use App\Models\Transaction;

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

    public function test_sync_splits_offline_tenders_into_split_payment(): void
    {
        $this->openShift();

        $response = $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                [
                    'client_uuid' => '550e8400-e29b-41d4-a716-446655440022',
                    'items' => [
                        ['product_id' => $this->product->id, 'qty' => 2],
                    ],
                    'payment_method' => 'split',
                    'tenders' => [
                        ['method' => 'cash', 'amount' => 12000, 'cash_received' => 12000],
                        ['method' => 'cash', 'amount' => 8000],
                    ],
                ],
            ],
        ])->assertOk();

        $uuid = '550e8400-e29b-41d4-a716-446655440022';

        $response->assertJsonPath('data.results.0.status', 'synced')
            ->assertJsonPath('data.results.0.grand_total', 20000);

        $transaction = Transaction::where('client_uuid', $uuid)->firstOrFail();

        $this->assertSame('split', $transaction->payment_method);
        $this->assertSame(20000, $transaction->grand_total);
        $this->assertCount(2, $transaction->tenders);
        // Kolom cash = total uang diterima di seluruh tender cash (12000 + 8000).
        $this->assertSame(20000, $transaction->cash);
        $this->assertSame(0, $transaction->change);
    }

    public function test_sync_duplicate_tender_payload_is_idempotent(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440023';
        $payload = [
            'client_uuid' => $uuid,
            'items' => [
                ['product_id' => $this->product->id, 'qty' => 1],
            ],
            'payment_method' => 'split',
            'tenders' => [
                ['method' => 'cash', 'amount' => 5000, 'cash_received' => 5000],
                ['method' => 'cash', 'amount' => 5000],
            ],
        ];

        $this->postJson('/api/v1/pos/transactions/sync', ['transactions' => [$payload]])
            ->assertJsonPath('data.results.0.status', 'synced');

        $first = Transaction::where('client_uuid', $uuid)->firstOrFail();

        // Flush kedua dengan payload identik → duplicate, tanpa transaksi baru.
        $this->postJson('/api/v1/pos/transactions/sync', ['transactions' => [$payload]])
            ->assertJsonPath('data.results.0.status', 'duplicate');

        $this->assertSame(1, Transaction::where('client_uuid', $uuid)->count());
        $this->assertCount(2, $first->tenders);
    }

    public function test_sync_detects_tender_change_conflict_for_same_uuid(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440024';

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                [
                    'client_uuid' => $uuid,
                    'items' => [
                        ['product_id' => $this->product->id, 'qty' => 1],
                    ],
                    'payment_method' => 'split',
                    'tenders' => [
                        ['method' => 'cash', 'amount' => 5000],
                        ['method' => 'cash', 'amount' => 5000],
                    ],
                ],
            ],
        ])->assertJsonPath('data.results.0.status', 'synced');

        // UUID sama, tender berbeda → conflict (fingerprint menyertakan tenders).
        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                [
                    'client_uuid' => $uuid,
                    'items' => [
                        ['product_id' => $this->product->id, 'qty' => 1],
                    ],
                    'payment_method' => 'split',
                    'tenders' => [
                        ['method' => 'cash', 'amount' => 7000],
                        ['method' => 'cash', 'amount' => 3000],
                    ],
                ],
            ],
        ])->assertJsonPath('data.results.0.status', 'conflict');

        $this->assertSame(1, Transaction::where('client_uuid', $uuid)->count());
    }

    public function test_resolve_keep_server_retires_the_conflict(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440031';

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                [
                    'client_uuid' => $uuid,
                    'items' => [['product_id' => $this->product->id, 'qty' => 1]],
                    'cash' => 50000,
                ],
            ],
        ])->assertJsonPath('data.results.0.status', 'synced');

        $transaction = Transaction::where('client_uuid', $uuid)->firstOrFail();

        $this->postJson("/api/v1/pos/transactions/{$uuid}/resolve", [
            'action' => 'keep_server',
        ])->assertOk()
            ->assertJsonPath('data.status', 'duplicate')
            ->assertJsonPath('data.transaction_id', $transaction->id);

        // Transaksi server tidak berubah.
        $this->assertSame(1, $transaction->details()->count());
        $this->assertSame(1, (int) $transaction->details()->first()->qty);
    }

    public function test_resolve_override_updates_totals_stock_and_fingerprint(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440032';
        $items = [['product_id' => $this->product->id, 'qty' => 1]];

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                ['client_uuid' => $uuid, 'items' => $items, 'cash' => 50000],
            ],
        ])->assertJsonPath('data.results.0.status', 'synced');

        $transaction = Transaction::where('client_uuid', $uuid)->firstOrFail();
        $this->assertSame(10000, (int) $transaction->grand_total);
        // 50 awal, checkout qty 1 → 49.
        $this->assertSame(49, (int) $this->warehouse->products()
            ->where('product_id', $this->product->id)->first()->pivot->stock);

        $this->postJson("/api/v1/pos/transactions/{$uuid}/resolve", [
            'action' => 'override',
            'items' => [['product_id' => $this->product->id, 'qty' => 3]],
        ])->assertOk()
            ->assertJsonPath('data.status', 'synced')
            ->assertJsonPath('data.grand_total', 30000);

        $transaction->refresh();
        $this->assertSame(3, (int) $transaction->details()->first()->qty);
        $this->assertSame(30000, (int) $transaction->grand_total);
        // Konsumsi naik 1 → 3: delta = 1 - 3 = -2 → stok 49 - 2 = 47.
        $this->assertSame(47, (int) $this->warehouse->products()
            ->where('product_id', $this->product->id)->first()->pivot->stock);

        // Flush ulang payload yang sama → fingerprint cocok → duplicate (bukan conflict).
        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                ['client_uuid' => $uuid, 'items' => [['product_id' => $this->product->id, 'qty' => 3]]],
            ],
        ])->assertJsonPath('data.results.0.status', 'duplicate');

        $this->assertSame(1, Transaction::where('client_uuid', $uuid)->count());
    }

    public function test_resolve_requires_items_for_override(): void
    {
        $this->openShift();

        $uuid = '550e8400-e29b-41d4-a716-446655440033';

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                ['client_uuid' => $uuid, 'items' => [['product_id' => $this->product->id, 'qty' => 1]], 'cash' => 50000],
            ],
        ])->assertJsonPath('data.results.0.status', 'synced');

        $this->postJson("/api/v1/pos/transactions/{$uuid}/resolve", [
            'action' => 'override',
        ])->assertStatus(422)->assertJsonValidationErrors('items');
    }
}
