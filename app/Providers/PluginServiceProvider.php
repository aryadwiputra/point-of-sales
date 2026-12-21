<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

/**
 * Registers the plugins listed in config/plugins.php.
 *
 * A plugin is a ServiceProvider under `plugins/<Slug>/` (autoloaded via the
 * `Plugins\` PSR-4 namespace). Each entry maps a slug to its provider class
 * and an `enabled` flag, so an operator can toggle a plugin without removing
 * its files. Only enabled plugins whose provider class exists are registered.
 */
class PluginServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        foreach (config('plugins.plugins', []) as $slug => $definition) {
            if (! ($definition['enabled'] ?? false)) {
                continue;
            }

            $provider = $definition['provider'] ?? null;

            if (! $provider || ! class_exists($provider)) {
                continue;
            }

            $this->app->register($provider);
        }
    }
}
