import { Head, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PageHeader from '@/Components/UI/PageHeader';
import Card from '@/Components/UI/Card';
import Field from '@/Components/UI/Field';
import Select from '@/Components/UI/Select';
import Button from '@/Components/UI/Button';
import {
    APPEARANCE_COLORS,
    APPEARANCE_FONTS,
    APPEARANCE_MODES,
    APPEARANCE_THEMES,
    normalizeAppearance,
} from '@/Themes/appearance';

export default function Appearance({ appearance, appearanceThemes }) {
    const { t } = useTranslation();
    // Plugins may register extra themes server-side; fall back to built-ins.
    const themes =
        appearanceThemes && appearanceThemes.length > 0
            ? appearanceThemes
            : APPEARANCE_THEMES;
    const initial = normalizeAppearance(appearance, themes);
    const { data, setData, put, processing, errors } = useForm({
        theme: initial.theme,
        mode: initial.mode,
        color: initial.color,
        font: initial.font,
    });

    const submit = (event) => {
        event.preventDefault();

        put(route('appearance.update'), {
            preserveScroll: true,
            onSuccess: () => window.location.reload(),
        });
    };

    return (
        <>
            <Head title={t('appearance.title')} />

            <div className="space-y-6">
                <PageHeader
                    title={t('appearance.title')}
                    description={t('appearance.subtitle')}
                />

                <Card title={t('appearance.classicCardTitle')} description={t('appearance.classicCardDescription')}>
                    <form onSubmit={submit} className="max-w-2xl space-y-4">
                        <Field label={t('appearance.theme')} hint={t('appearance.themeHint')} error={errors.theme}>
                            <Select value={data.theme} onChange={(event) => setData('theme', event.target.value as typeof data.theme)}>
                                {themes.map((theme) => (
                                    <option key={theme} value={theme}>
                                        {t(`appearance.themes.${theme}`)}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('appearance.mode')} hint={t('appearance.modeHint')} error={errors.mode}>
                            <Select value={data.mode} onChange={(event) => setData('mode', event.target.value as typeof data.mode)}>
                                {APPEARANCE_MODES.map((mode) => (
                                    <option key={mode} value={mode}>
                                        {t(`appearance.modes.${mode}`)}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('appearance.color')} hint={t('appearance.colorHint')} error={errors.color}>
                            <Select value={data.color} onChange={(event) => setData('color', event.target.value as typeof data.color)}>
                                {APPEARANCE_COLORS.map((color) => (
                                    <option key={color} value={color}>
                                        {t(`appearance.colors.${color}`)}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t('appearance.font')} hint={t('appearance.fontHint')} error={errors.font}>
                            <Select value={data.font} onChange={(event) => setData('font', event.target.value as typeof data.font)}>
                                {APPEARANCE_FONTS.map((font) => (
                                    <option key={font} value={font}>
                                        {t(`appearance.fonts.${font}`)}
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t('appearance.accountNote')}
                            </p>
                            <Button type="submit" loading={processing}>
                                {processing ? t('appearance.saving') : t('appearance.save')}
                            </Button>
                        </div>
                    </form>
                </Card>

                <Card title={t('appearance.aboutTitle')}>
                    <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                        <p>{t('appearance.aboutBody')}</p>
                        <p>{t('appearance.aboutClassic')}</p>
                    </div>
                </Card>
            </div>
        </>
    );
}

Appearance.layout = (page) => <DashboardLayout children={page} />;
