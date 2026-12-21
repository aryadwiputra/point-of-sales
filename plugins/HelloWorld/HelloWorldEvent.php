<?php

namespace Plugins\HelloWorld;

/**
 * Fired when the Hello World plugin's endpoint is hit. Listeners can react
 * to it — the bundled HelloWorldListener logs the greeting for demonstration.
 */
class HelloWorldEvent
{
    public function __construct(
        public readonly string $greeting,
        public readonly int $hits,
    ) {}
}
