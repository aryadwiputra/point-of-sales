<?php

namespace Tests\Feature\Api\Pos;

class PosCartTest extends PosApiTestCase
{
    public function test_add_update_and_remove_cart_item(): void
    {
        $this->openShift();

        $cart = $this->addProductToCart(1);

        $this->putJson("/api/v1/pos/cart/{$cart->id}", ['qty' => 3])
            ->assertOk()
            ->assertJsonPath('data.qty', 3)
            ->assertJsonPath('data.price', 30000);

        $this->deleteJson("/api/v1/pos/cart/{$cart->id}")
            ->assertNoContent();

        $this->assertDatabaseCount('carts', 0);
    }

    public function test_clear_cart_removes_all_active_items(): void
    {
        $this->openShift();

        $this->addProductToCart(1);
        $this->addProductToCart(2);

        $this->deleteJson('/api/v1/pos/cart')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseCount('carts', 0);
    }
}
