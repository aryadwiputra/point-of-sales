import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, useForm } from '@inertiajs/react';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import toast from 'react-hot-toast';
import { IconTarget, IconDeviceFloppy } from '@tabler/icons-react';
import { formatCurrency } from '@/Utils/format';

export default function Target({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        monthly_sales_target: settings?.monthly_sales_target || '',
    });

    const submit = (event) => {
        event.preventDefault();

        post(route('settings.target.update'), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.target.saved')),
            onError: () => toast.error(t('settings.target.saveFailed')),
        });
    };

    return (
        <>
            <Head title={t('settings.target.title')} />

            <div className="max-w-3xl space-y-6">
                <PageHeader title={t('settings.target.title')} description={t('settings.target.subtitle')} />

                <Card bodyClassName="p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <div className="flex items-start gap-4">
                            <div className="rounded-xl bg-[var(--m-accent-soft)] p-3">
                                <IconTarget size={24} className="text-[var(--m-accent)]" aria-hidden="true" />
                            </div>
                            <div className="flex-1">
                                <Field
                                    label={t('settings.target.monthlyTargetLabel')}
                                    error={errors.monthly_sales_target}
                                >
                                    <Input
                                        type="number"
                                        value={data.monthly_sales_target}
                                        onChange={(event) => setData('monthly_sales_target', event.target.value)}
                                        placeholder={t('settings.target.placeholder')}
                                        className="h-12"
                                    />
                                </Field>
                                {Number(data.monthly_sales_target) > 0 && (
                                    <p className="mt-2 text-sm text-[var(--m-muted)]">
                                        {t('settings.target.targetColon')}{' '}
                                        {formatCurrency(data.monthly_sales_target)}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-[var(--m-border)] pt-4">
                            <Button type="submit" loading={processing}>
                                <IconDeviceFloppy size={18} aria-hidden="true" />
                                {processing ? t('common.buttons.saving') : t('settings.genericSaveTarget')}
                            </Button>
                        </div>
                    </form>
                </Card>

                <div className="rounded-xl border border-[var(--m-accent)]/20 bg-[var(--m-accent-soft)]/40 p-4">
                    <p className="text-sm text-[var(--m-text)]">
                        <strong>{t('settings.target.tipLabel')}</strong> {t('settings.target.progressHint')}
                    </p>
                </div>
            </div>
        </>
    );
}

Target.layout = (page) => <DashboardLayout children={page} />;