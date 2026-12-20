import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, useForm } from '@inertiajs/react';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Fieldset from '@/Themes/Modern/Components/UI/Fieldset';
import Repeater from '@/Themes/Modern/Components/UI/Repeater';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { IconDeviceFloppy, IconGift, IconMedal } from '@tabler/icons-react';
import toast from 'react-hot-toast';

type LoyaltyTier = { key: string; label: string; minimum_total_spent?: number };
type LoyaltySettings = {
    enable_earn: boolean;
    enable_redeem: boolean;
    earn_rate_amount: number;
    redeem_point_value: number;
    tiers: LoyaltyTier[];
};

export default function Loyalty({ settings }: { settings: LoyaltySettings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        enable_earn: Boolean(settings.enable_earn),
        enable_redeem: Boolean(settings.enable_redeem),
        earn_rate_amount: String(settings.earn_rate_amount ?? 0),
        redeem_point_value: String(settings.redeem_point_value ?? 0),
        tiers: settings.tiers.reduce((accumulator, tier) => {
            accumulator[tier.key] = String(tier.minimum_total_spent ?? 0);

            return accumulator;
        }, {}),
    });

    const submit = (event) => {
        event.preventDefault();

        post(route('settings.loyalty.update'), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.loyalty.saved')),
            onError: () => toast.error(t('settings.loyalty.saveFailed')),
        });
    };

    return (
        <>
            <Head title={t('settings.loyalty.title')} />

            <div className="max-w-5xl space-y-6">
                <PageHeader title={t('settings.loyalty.subtitle')} description={t('settings.loyalty.description')} />

                <Card bodyClassName="p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <div className="grid gap-6 lg:grid-cols-2">
                            <section className="rounded-xl border border-[var(--m-border)] p-5">
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]">
                                        <IconGift size={22} aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('settings.loyalty.earnRedeem')}</h2>
                                        <p className="text-sm text-[var(--m-muted)]">{t('settings.loyalty.earnRedeemDescription')}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-3">
                                        <Switch
                                            checked={data.enable_earn}
                                            onChange={(event) => setData('enable_earn', event.target.checked)}
                                            label={t('settings.loyalty.enableEarn')}
                                        />
                                    </div>
                                    <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] px-4 py-3">
                                        <Switch
                                            checked={data.enable_redeem}
                                            onChange={(event) => setData('enable_redeem', event.target.checked)}
                                            label={t('settings.loyalty.enableRedeem')}
                                        />
                                    </div>

                                    <Field label={t('settings.loyalty.earnRateLabel')} error={errors.earn_rate_amount}>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={data.earn_rate_amount}
                                            onChange={(event) => setData('earn_rate_amount', event.target.value)}
                                            className="h-11"
                                        />
                                    </Field>

                                    <Field label={t('settings.loyalty.redeemRateLabel')} error={errors.redeem_point_value}>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={data.redeem_point_value}
                                            onChange={(event) => setData('redeem_point_value', event.target.value)}
                                            className="h-11"
                                        />
                                    </Field>
                                </div>
                            </section>

                            <section className="rounded-xl border border-[var(--m-border)] p-5">
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--m-warning-soft)] text-[var(--m-warning)]">
                                        <IconMedal size={22} aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('settings.loyalty.tierThreshold')}</h2>
                                        <p className="text-sm text-[var(--m-muted)]">{t('settings.loyalty.tierThresholdDescription')}</p>
                                    </div>
                                </div>

                                <Fieldset error={errors.tiers}>
                                    <Repeater
                                        items={settings.tiers}
                                        getKey={(tier) => tier.key}
                                        renderItem={(tier) => (
                                            <Field label={tier.label}>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={data.tiers[tier.key] || ''}
                                                    onChange={(event) =>
                                                        setData('tiers', {
                                                            ...data.tiers,
                                                            [tier.key]: event.target.value,
                                                        })
                                                    }
                                                    className="h-11"
                                                />
                                            </Field>
                                        )}
                                    />
                                </Fieldset>
                            </section>
                        </div>

                        <div className="flex justify-end border-t border-[var(--m-border)] pt-4">
                            <Button type="submit" loading={processing}>
                                <IconDeviceFloppy size={18} aria-hidden="true" />
                                {processing ? t('common.buttons.saving') : t('settings.genericSaveSettings')}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </>
    );
}

Loyalty.layout = (page) => <DashboardLayout children={page} />;