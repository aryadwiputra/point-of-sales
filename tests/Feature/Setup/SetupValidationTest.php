<?php

namespace Tests\Feature\Setup;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SetupValidationTest extends TestCase
{
    use RefreshDatabase;

    public function test_setup_requires_store_admin_branch_and_warehouse_fields(): void
    {
        $this->post(route('setup.store'), [])
            ->assertSessionHasErrors([
                'store_name',
                'business_type',
                'categories',
                'user_name',
                'user_email',
                'password',
                'warehouse_code',
                'warehouse_name',
                'branches',
            ]);
    }

    public function test_setup_rejects_unknown_business_type(): void
    {
        $this->post(route('setup.store'), ['business_type' => 'crypto'])
            ->assertSessionHasErrors('business_type');
    }
}
