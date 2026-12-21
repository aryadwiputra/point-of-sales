import { useState } from 'react';
import type { ReactNode } from 'react';
import { router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import {
    APPEARANCE_COLORS,
    APPEARANCE_DENSITIES,
    APPEARANCE_FONTS,
    APPEARANCE_MODES,
    APPEARANCE_THEMES,
    COLOR_SWATCHES,
    normalizeAppearance,
} from '@/Themes/appearance';
import type { Appearance } from '@/Themes/appearance';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import { cn } from '@/Components/UI/cn';

type Errors = Record<string, string | undefined>;

export default function AppearanceForm() {
    const { t } = useTranslation();
    const page = usePage().props as unknown as {
        appearance?: Appearance;
        appearanceThemes?: string[];
        errors?: Errors;
    };
    const errors = page.errors ?? {};
    // Plugins may register extra themes server-side; fall back to built-ins.
    const themes =
        page.appearanceThemes && page.appearanceThemes.length > 0
            ? page.appearanceThemes
            : APPEARANCE_THEMES;
    const initial = normalizeAppearance(page.appearance, themes);
    const [data, setData] = useState<Appearance>(() => initial);
    const [submitting, setSubmitting] = useState(false);
    const isDirty =
        data.theme !== initial.theme ||
        data.mode !== initial.mode ||
        data.color !== initial.color ||
        data.font !== initial.font ||
        data.density !== initial.density;

    const update = <K extends keyof Appearance>(key: K, value: Appearance[K]) => {
        setData((current) => ({ ...current, [key]: value }));
    };

    const save = (overrides: Partial<Appearance> = {}) => {
        setSubmitting(true);
        const returnTo = window.location.href;

        router.put(route('appearance.update'), { ...data, ...overrides }, {
            preserveScroll: true,
            onFinish: () => setSubmitting(false),
            onSuccess: () => window.location.assign(returnTo),
        });
    };

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                save();
            }}
        >
            <Fieldset
                legend={t('appearance.theme')}
                hint={t('appearance.themeHint')}
                error={errors.theme}
            >
                <div className="grid gap-2 sm:grid-cols-2">
                    {themes.map((theme) => (
                        <Choice
                            key={theme}
                            selected={data.theme === theme}
                            onClick={() => update('theme', theme)}
                            title={t(`appearance.themes.${theme}`)}
                            description={t(`appearance.themeDescriptions.${theme}`)}
                        />
                    ))}
                </div>
            </Fieldset>

            <Fieldset
                legend={t('appearance.mode')}
                hint={t('appearance.modeHint')}
                error={errors.mode}
            >
                <div className="grid grid-cols-3 gap-2">
                    {APPEARANCE_MODES.map((mode) => (
                        <Choice
                            key={mode}
                            compact
                            selected={data.mode === mode}
                            onClick={() => update('mode', mode)}
                            title={t(`appearance.modes.${mode}`)}
                        />
                    ))}
                </div>
            </Fieldset>

            <Fieldset
                legend={t('appearance.color')}
                hint={t('appearance.colorHint')}
                error={errors.color}
            >
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {APPEARANCE_COLORS.map((color) => (
                        <Button
                            key={color}
                            variant="ghost"
                            fullWidth
                            aria-pressed={data.color === color}
                            onClick={() => update('color', color)}
                            className={cn(
                                '!h-auto justify-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-normal',
                                data.color === color
                                    ? 'border-[var(--m-accent)] bg-[var(--m-accent-soft)] font-medium text-[var(--m-text)]'
                                    : 'border-[var(--m-border)] text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]',
                            )}
                        >
                            <span
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 rounded-full"
                                style={{ backgroundColor: COLOR_SWATCHES[color] }}
                            />
                            <span className="truncate">{t(`appearance.colors.${color}`)}</span>
                        </Button>
                    ))}
                </div>
            </Fieldset>

            <Fieldset
                legend={t('appearance.font')}
                hint={t('appearance.fontHint')}
                error={errors.font}
            >
                <div className="grid gap-2 sm:grid-cols-3">
                    {APPEARANCE_FONTS.map((font) => (
                        <Choice
                            key={font}
                            selected={data.font === font}
                            onClick={() => update('font', font)}
                            title={t(`appearance.fonts.${font}`)}
                            description={t(`appearance.fontDescriptions.${font}`)}
                        />
                    ))}
                </div>
            </Fieldset>

            <Fieldset
                legend={t('appearance.density')}
                hint={t('appearance.densityHint')}
                error={errors.density}
            >
                <div className="grid grid-cols-2 gap-2">
                    {APPEARANCE_DENSITIES.map((density) => (
                        <Choice
                            key={density}
                            compact
                            selected={data.density === density}
                            onClick={() => update('density', density)}
                            title={t(`appearance.densities.${density}`)}
                        />
                    ))}
                </div>
            </Fieldset>

            <div
                className="modern-theme-tokens"
                data-m-mode={data.mode}
                data-color={data.color}
                data-font={data.font}
                data-density={data.density}
            >
              <Card
                  title={t('appearance.preview')}
                  description={t('appearance.previewHint')}
                  bodyClassName="space-y-3 p-4"
                  className="shadow-none"
              >
                <p className="text-sm text-[var(--m-muted)]">{t('appearance.previewText')}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm">{t('appearance.previewPrimary')}</Button>
                    <Button size="sm" variant="secondary">
                        {t('appearance.previewSecondary')}
                    </Button>
                    <span className="rounded-full bg-[var(--m-success-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--m-success)]">
                        {t('appearance.previewStatus')}
                    </span>
                </div>
              </Card>
            </div>

            <div className="flex flex-col gap-2 border-t border-[var(--m-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                    <p className="text-xs text-[var(--m-muted)]">{t('appearance.accountNote')}</p>
                    {isDirty && (
                        <p className="text-xs font-medium text-[var(--m-warning)]" role="status">
                            {t('appearance.unsavedChanges')}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isDirty && (
                        <Button variant="secondary" onClick={() => setData(initial)} disabled={submitting}>
                            {t('common.buttons.reset')}
                        </Button>
                    )}
                    {initial.theme === 'modern' && (
                        <Button variant="ghost" onClick={() => save({ theme: 'classic' })} disabled={submitting}>
                            {t('appearance.restoreClassic')}
                        </Button>
                    )}
                    <Button type="submit" loading={submitting}>
                        {submitting ? t('appearance.saving') : t('appearance.save')}
                    </Button>
                </div>
            </div>
        </form>
    );
}

function Fieldset({
    legend,
    hint,
    error,
    children,
}: {
    legend: string;
    hint: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[var(--m-text)]">{legend}</legend>
            <p className="text-xs leading-relaxed text-[var(--m-muted)]">{hint}</p>
            {children}
            {error && <p className="text-xs font-medium text-[var(--m-danger)]">{error}</p>}
        </fieldset>
    );
}

function Choice({
    selected,
    onClick,
    title,
    description,
    compact = false,
}: {
    selected: boolean;
    onClick: () => void;
    title: string;
    description?: string;
    compact?: boolean;
}) {
    return (
        <Button
            variant="ghost"
            fullWidth
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                '!h-auto justify-start rounded-xl border text-left font-normal',
                compact ? 'px-3 py-2.5' : 'px-3.5 py-3',
                selected
                    ? 'border-[var(--m-accent)] bg-[var(--m-accent-soft)] text-[var(--m-text)]'
                    : 'border-[var(--m-border)] text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)] hover:text-[var(--m-text)]',
            )}
        >
            <span className="block w-full">
                <span className={cn('block text-sm', selected ? 'font-semibold' : 'font-medium')}>{title}</span>
                {description && <span className="mt-1 block text-xs leading-relaxed opacity-80">{description}</span>}
            </span>
        </Button>
    );
}
