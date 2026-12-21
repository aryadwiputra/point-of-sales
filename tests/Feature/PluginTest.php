<?php

namespace Tests\Feature;

use App\Models\User;
use App\Providers\PluginServiceProvider;
use App\Support\Appearance\Appearance;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Plugins\HelloWorld\HelloWorldEvent;
use Tests\TestCase;

class PluginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
    }

    public function test_registry_skips_a_disabled_plugin(): void
    {
        // The bundled plugin is registered once at boot.
        $count = fn () => count(
            collect($this->app['router']->getRoutes()->getRoutes())
                ->filter(fn ($route) => str_contains($route->uri(), 'hello-world'))
                ->all()
        );

        $this->assertSame(1, $count());

        // Disabling must not add another registration on re-register.
        config(['plugins.plugins.hello-world.enabled' => false]);
        (new PluginServiceProvider($this->app))->register();

        $this->assertSame(1, $count(), 'A disabled plugin must not be re-registered.');
    }

    public function test_hello_world_endpoint_returns_greeting_and_increments_hits(): void
    {
        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        Sanctum::actingAs($user, ['*']);

        $this->getJson('/api/v1/hello-world')
            ->assertOk()
            ->assertJsonPath('data.plugin', 'hello-world')
            ->assertJsonPath('data.message', 'Halo, Dikasir!')
            ->assertJsonPath('data.hits', 1);

        $this->getJson('/api/v1/hello-world')
            ->assertOk()
            ->assertJsonPath('data.hits', 2);
    }

    public function test_hello_world_event_is_fired(): void
    {
        $fired = 0;

        $this->app['events']->listen(HelloWorldEvent::class, function () use (&$fired) {
            $fired++;
        });

        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        Sanctum::actingAs($user, ['*']);

        $this->getJson('/api/v1/hello-world')->assertOk();

        $this->assertSame(1, $fired);
    }

    public function test_plugin_registers_hello_appearance_theme(): void
    {
        $this->assertContains('hello', config('appearance.themes'));

        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        // appearance_theme is not mass-assignable (hidden); forceFill matches
        // the UpdateAppearanceAction path.
        $user->forceFill(['appearance_theme' => 'hello'])->save();

        $this->assertSame('hello', Appearance::for($user->fresh())['theme']);
    }

    public function test_shared_props_expose_theme_list_to_the_frontend(): void
    {
        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        $user->markEmailAsVerified();

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn ($page) => $page
                ->where('appearanceThemes', ['classic', 'modern', 'hello']));
    }

    public function test_appearance_request_accepts_plugin_theme(): void
    {
        $user = User::where('email', 'arya@gmail.com')->firstOrFail();
        $user->markEmailAsVerified();

        $this->actingAs($user)
            ->put(route('appearance.update'), [
                'theme' => 'hello',
                'mode' => 'system',
                'color' => 'indigo',
                'font' => 'inter',
                'density' => 'comfortable',
            ])
            ->assertRedirect();

        $this->assertSame('hello', $user->fresh()->appearance_theme);
    }
}
