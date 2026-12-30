<?php

namespace Tests\Feature\Api\Pos;

class PosCheckoutTest extends PosApiTestCase
{
    public function test_checkout_returns_expected_transaction_shape(): void
    {
        $this->openShift();
        $this->addProductToCart(2);

        $this->postJson('/api/v1/pos/checkout', [
            'payment_method' => 'cash',
            'cash' => 50000,
        ])->assertCreated()
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'id',
                    'invoice',
                    'subtotal',
                    'discount',
                    'shipping_cost',
                    'tax_rate',
                    'tax_total',
                    'grand_total',
                    'cash',
                    'change',
                    'payment_method',
                    'payment_status',
                    'created_at',
                ],
            ])
            ->assertJsonPath('data.payment_method', 'cash')
            ->assertJsonPath('data.payment_status', 'paid')
            ->assertJsonPath('data.grand_total', 20000)
            ->assertJsonPath('data.change', 30000);

        $this->assertDatabaseCount('carts', 0);
        $this->assertDatabaseHas('products', [
            'id' => $this->product->id,
            'stock' => 48,
        ]);
    }

    public function test_checkout_without_source_defaults_to_pos(): void
    {
        $this->openShift();
        $this->addProductToCart(1);

        $response = $this->postJson('/api/v1/pos/checkout', [
            'payment_method' => 'cash',
            'cash' => 10000,
        ]);

        $response->assertCreated()->assertJsonPath('data.source', 'pos');
    }

    public function test_checkout_accepts_explicit_source(): void
    {
        $this->openShift();
        $this->addProductToCart(1);

        $this->postJson('/api/v1/pos/checkout', [
            'payment_method' => 'cash',
            'cash' => 10000,
            'source' => 'api',
        ])->assertCreated()->assertJsonPath('data.source', 'api');
    }
}
