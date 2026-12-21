<?php

use Plugins\HelloWorld\Providers\HelloWorldServiceProvider;

return [
    /*
    |--------------------------------------------------------------------------
    | Plugin registry
    |--------------------------------------------------------------------------
    |
    | Third-party and bundled plugins live under `plugins/`, autoloaded via
    | the `Plugins\` PSR-4 namespace (composer.json). Each plugin is a
    | ServiceProvider that can register routes, events, listeners, views,
    | and appearance theme entries.
    |
    | A plugin is active only when listed here AND its service provider
    | exists. `enabled` lets an operator toggle a plugin without removing
    | its files; the bundled example plugin ships enabled.
    |
    | To add a plugin:
    |   1. Create plugins/<Slug>/Providers/<Slug>ServiceProvider.php
    |   2. Add '<slug>' => ['provider' => Plugins\<Slug>\Providers\<Slug>ServiceProvider::class, 'enabled' => true]
    |   3. composer dump-autoload
    |
    */

    'plugins' => [
        'hello-world' => [
            'provider' => HelloWorldServiceProvider::class,
            'enabled' => true,
        ],
    ],
];
