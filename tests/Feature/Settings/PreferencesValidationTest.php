<?php

namespace Tests\Feature\Settings;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PreferencesValidationTest extends TestCase
{
    use RefreshDatabase;

    private function user(): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        return $user;
    }

    public function test_language_switch_requires_supported_locale(): void
    {
        $this->postJson(route('language.switch'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('locale');

        $this->postJson(route('language.switch'), ['locale' => 'fr'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('locale');
    }

    public function test_outlet_switch_requires_integer_outlet_id(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->postJson(route('outlet.switch'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('outlet_id');

        $this->actingAs($user)
            ->postJson(route('outlet.switch'), ['outlet_id' => 'not-an-id'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('outlet_id');
    }

    public function test_low_stock_notification_requires_existing_product(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->postJson(route('notifications.stock.read'), [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('product_id');

        $this->actingAs($user)
            ->postJson(route('notifications.stock.read'), ['product_id' => 999999])
            ->assertStatus(422)
            ->assertJsonValidationErrors('product_id');
    }

    public function test_region_endpoints_require_parent_code(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->getJson(route('regions.regencies'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('province_id');

        $this->actingAs($user)
            ->getJson(route('regions.districts'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('regency_id');

        $this->actingAs($user)
            ->getJson(route('regions.villages'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('district_id');
    }
}
