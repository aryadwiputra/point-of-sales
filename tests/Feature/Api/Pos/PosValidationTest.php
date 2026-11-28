<?php

namespace Tests\Feature\Api\Pos;

class PosValidationTest extends PosApiTestCase
{
    public function test_cart_add_requires_product_and_qty(): void
    {
        $this->postJson('/api/v1/pos/cart', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['product_id', 'qty']);
    }

    public function test_cart_add_rejects_invalid_qty_and_unit(): void
    {
        $this->postJson('/api/v1/pos/cart', [
            'product_id' => $this->product->id,
            'qty' => 0,
            'unit_id' => 999999,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['qty', 'unit_id']);
    }

    public function test_cart_update_requires_qty_and_rejects_zero(): void
    {
        $this->openShift();
        $cart = $this->addProductToCart(1);

        $this->putJson("/api/v1/pos/cart/{$cart->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('qty');

        $this->putJson("/api/v1/pos/cart/{$cart->id}", ['qty' => 0])
            ->assertStatus(422)
            ->assertJsonValidationErrors('qty');
    }

    public function test_cart_hold_rejects_overlong_label(): void
    {
        $this->postJson('/api/v1/pos/hold', ['label' => str_repeat('a', 51)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('label');
    }

    public function test_shift_open_requires_opening_cash_and_valid_notes(): void
    {
        $this->postJson('/api/v1/pos/shift/open', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('opening_cash');

        $this->postJson('/api/v1/pos/shift/open', [
            'opening_cash' => -1,
            'notes' => str_repeat('a', 256),
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['opening_cash', 'notes']);
    }

    public function test_shift_close_requires_closing_cash(): void
    {
        $this->postJson('/api/v1/pos/shift/close', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('closing_cash');
    }

    public function test_checkout_pay_later_requires_customer_and_due_date(): void
    {
        $this->postJson('/api/v1/pos/checkout', ['payment_method' => 'pay_later'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'due_date']);
    }

    public function test_checkout_rejects_unknown_customer_and_invalid_payment_method(): void
    {
        $this->postJson('/api/v1/pos/checkout', [
            'customer_id' => 999999,
            'payment_method' => 'crypto',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id', 'payment_method']);
    }

    public function test_sync_requires_transactions_and_item_fields(): void
    {
        $this->postJson('/api/v1/pos/transactions/sync', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('transactions');

        $this->postJson('/api/v1/pos/transactions/sync', [
            'transactions' => [
                ['client_uuid' => 'not-a-uuid'],
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['transactions.0.client_uuid', 'transactions.0.items']);
    }
}
