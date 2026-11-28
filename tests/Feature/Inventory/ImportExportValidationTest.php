<?php

namespace Tests\Feature\Inventory;

use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class ImportExportValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);
    }

    public function test_web_import_products_requires_file(): void
    {
        $this->post(route('import.products'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['file']);
    }

    public function test_web_import_products_rejects_invalid_mime_type(): void
    {
        $this->post(route('import.products'), [
            'file' => UploadedFile::fake()->create('products.txt', 1, 'text/plain'),
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['file']);
    }

    public function test_web_import_products_rejects_oversized_file(): void
    {
        $this->post(route('import.products'), [
            'file' => UploadedFile::fake()->create('products.csv', 6000, 'text/csv'),
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['file']);
    }

    public function test_web_import_customers_requires_file(): void
    {
        $this->post(route('import.customers'), [])
            ->assertStatus(302)
            ->assertSessionHasErrors(['file']);
    }

    public function test_web_import_customers_rejects_invalid_mime_type(): void
    {
        $this->post(route('import.customers'), [
            'file' => UploadedFile::fake()->create('customers.txt', 1, 'text/plain'),
        ])
            ->assertStatus(302)
            ->assertSessionHasErrors(['file']);
    }
}
