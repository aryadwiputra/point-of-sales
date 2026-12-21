<?php

namespace App\Support\Appearance;

use App\Models\User;

final class Appearance
{
    public static function defaults(): array
    {
        return config('appearance.default');
    }

    /**
     * Validated appearance payload for the given account.
     *
     * @return array{theme: string, mode: string, color: string, font: string, density: string}
     */
    public static function for(?User $user): array
    {
        $defaults = self::defaults();

        if (! $user) {
            return $defaults;
        }

        return [
            'theme' => self::allowed('themes', $user->appearance_theme, $defaults['theme']),
            'mode' => self::allowed('modes', $user->appearance_mode, $defaults['mode']),
            'color' => self::allowed('colors', $user->appearance_color, $defaults['color']),
            'font' => self::allowed('fonts', $user->appearance_font, $defaults['font']),
            'density' => self::allowed('densities', $user->appearance_density, $defaults['density']),
        ];
    }

    /**
     * Resolve the page component for the current account.
     *
     * Unregistered pages retain their shared component; the layout selects the theme.
     */
    public static function page(?User $user, string $page): string
    {
        if (self::for($user)['theme'] !== 'modern') {
            return $page;
        }

        $modernPages = config('appearance.modern_pages', []);

        return $modernPages[$page] ?? $page;
    }

    /**
     * Map an appearance payload to persisted user columns.
     *
     * @return array{appearance_theme: string, appearance_mode: string, appearance_color: string, appearance_font: string, appearance_density: string}
     */
    public static function toColumns(array $attributes): array
    {
        $defaults = self::defaults();

        return [
            'appearance_theme' => self::allowed('themes', $attributes['theme'] ?? null, $defaults['theme']),
            'appearance_mode' => self::allowed('modes', $attributes['mode'] ?? null, $defaults['mode']),
            'appearance_color' => self::allowed('colors', $attributes['color'] ?? null, $defaults['color']),
            'appearance_font' => self::allowed('fonts', $attributes['font'] ?? null, $defaults['font']),
            'appearance_density' => self::allowed('densities', $attributes['density'] ?? null, $defaults['density']),
        ];
    }

    /**
     * @return list<string>
     */
    public static function presets(string $key): array
    {
        return config("appearance.{$key}", []);
    }

    /**
     * Register an additional appearance theme from a plugin.
     *
     * Plugins call this during boot to add a theme to the validated preset
     * list (config `appearance.themes`), so accounts may select it and the
     * appearance form renders it.
     */
    public static function registerTheme(string $slug): void
    {
        $themes = config('appearance.themes', []);

        if (! in_array($slug, $themes, true)) {
            $themes[] = $slug;
            config(['appearance.themes' => $themes]);
        }
    }

    private static function allowed(string $key, mixed $value, string $default): string
    {
        return is_string($value) && in_array($value, self::presets($key), true)
            ? $value
            : $default;
    }
}
