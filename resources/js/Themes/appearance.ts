export const APPEARANCE_THEMES = ['classic', 'modern'] as const;
export const APPEARANCE_MODES = ['light', 'dark', 'system'] as const;
export const APPEARANCE_COLORS = ['indigo', 'emerald', 'rose', 'amber', 'cafe'] as const;
export const APPEARANCE_FONTS = ['inter', 'jakarta', 'system'] as const;
export const APPEARANCE_DENSITIES = ['comfortable', 'compact'] as const;

export type AppearanceTheme = (typeof APPEARANCE_THEMES)[number];
export type AppearanceMode = (typeof APPEARANCE_MODES)[number];
export type AppearanceColor = (typeof APPEARANCE_COLORS)[number];
export type AppearanceFont = (typeof APPEARANCE_FONTS)[number];
export type AppearanceDensity = (typeof APPEARANCE_DENSITIES)[number];

export type Appearance = {
    theme: AppearanceTheme;
    mode: AppearanceMode;
    color: AppearanceColor;
    font: AppearanceFont;
    density: AppearanceDensity;
};

export const DEFAULT_APPEARANCE: Appearance = {
    theme: 'classic',
    mode: 'system',
    color: 'indigo',
    font: 'inter',
    density: 'comfortable',
};

export const COLOR_SWATCHES: Record<AppearanceColor, string> = {
    indigo: '#4f46e5',
    emerald: '#047857',
    rose: '#be123c',
    amber: '#b45309',
    cafe: '#f2be5c',
};

const allowed = <T extends string>(values: readonly T[], value: unknown, fallback: T): T =>
    typeof value === 'string' && (values as readonly string[]).includes(value) ? (value as T) : fallback;

/**
 * Normalize an appearance payload. `themes` lets the caller pass the dynamic
 * theme list from the server (plugins may register extra themes via
 * Appearance::registerTheme); it defaults to the built-in list.
 */
export function normalizeAppearance(
    value: Partial<Appearance> | null | undefined,
    themes: readonly string[] = APPEARANCE_THEMES,
): Appearance {
    return {
        theme: allowed(themes as readonly AppearanceTheme[], value?.theme, DEFAULT_APPEARANCE.theme),
        mode: allowed(APPEARANCE_MODES, value?.mode, DEFAULT_APPEARANCE.mode),
        color: allowed(APPEARANCE_COLORS, value?.color, DEFAULT_APPEARANCE.color),
        font: allowed(APPEARANCE_FONTS, value?.font, DEFAULT_APPEARANCE.font),
        density: allowed(APPEARANCE_DENSITIES, value?.density, DEFAULT_APPEARANCE.density),
    };
}
