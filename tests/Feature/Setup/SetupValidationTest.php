<?php

namespace Tests\Feature\Setup;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SetupValidationTest extends TestCase
{
    use RefreshDatabase;

    public function test_setup_requires_store_and_admin_fields(): void
    {
        // branch_mode wajib; saat kosong, cabang tidak divalidasi (single mode
        // membuat outlet dari nama toko di step 0). Kode/nama gudang utama tidak
        // diminta lagi — diturunkan dari outlet PUSAT + nama toko.
        $this->post(route('setup.store'), [])
            ->assertSessionHasErrors([
                'store_name',
                'business_type',
                'categories',
                'user_name',
                'user_email',
                'password',
                'branch_mode',
            ]);
    }

    public function test_setup_rejects_unknown_business_type(): void
    {
        $this->post(route('setup.store'), ['business_type' => 'crypto'])
            ->assertSessionHasErrors('business_type');
    }
}
