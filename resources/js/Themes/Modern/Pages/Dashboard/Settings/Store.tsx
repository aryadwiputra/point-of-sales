import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { useTranslation } from 'react-i18next';
import { Head, useForm } from '@inertiajs/react';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import toast from 'react-hot-toast';
import { useEffect, useState } from 'react';
import { IconBuildingStore, IconDeviceFloppy, IconPhoto, IconReceiptTax } from '@tabler/icons-react';

export default function Store({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors, reset } = useForm({
        store_name: settings.store_name || '',
        store_logo: null,
        store_address: settings.store_address || '',
        store_phone: settings.store_phone || '',
        store_email: settings.store_email || '',
        store_website: settings.store_website || '',
        store_city: settings.store_city || '',
        store_npwp: settings.store_npwp || '',
        store_nib: settings.store_nib || '',
        tax_default_rate: settings.tax_default_rate || '11.00',
    });

    const [logoPreview, setLogoPreview] = useState(settings.store_logo || null);

    useEffect(() => {
        return () => {
            if (logoPreview && logoPreview.startsWith('blob:')) {
                URL.revokeObjectURL(logoPreview);
            }
        };
    }, [logoPreview]);

    const submit = (event) => {
        event.preventDefault();

        post(route('settings.store.update'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('settings.storeProfile.saved'));
                reset('store_logo');
            },
            onError: () => toast.error(t('settings.storeProfile.saveFailed')),
        });
    };

    return (
        <>
            <Head title={t('settings.storeProfile.title')} />

            <div className="max-w-5xl space-y-6">
                <PageHeader
                    title={t('settings.storeProfile.pageTitle')}
                    description={t('settings.storeProfile.description')}
                />

                <Card bodyClassName="p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <div className="flex flex-col gap-6 lg:flex-row">
                            <div className="lg:w-1/3">
                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                                    <IconPhoto size={18} aria-hidden="true" />
                                    {t('settings.storeProfile.storeLogo')}
                                </h3>
                                <div className="mb-3 flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[var(--m-border-strong)] bg-[var(--m-surface-muted)]">
                                    {logoPreview ? (
                                        <img
                                            src={logoPreview.startsWith('http') || logoPreview.startsWith('/storage')
                                                ? logoPreview
                                                : `/storage/${logoPreview}`}
                                            alt={t('settings.storeProfile.logo')}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <IconBuildingStore size={36} className="text-[var(--m-faint)]" aria-hidden="true" />
                                    )}
                                </div>
                                <Field label={t('settings.storeProfile.uploadLogo')} error={errors.store_logo}>
                                    <Input
                                        type="file"
                                        accept="image/*"
                                        onChange={(event) => {
                                            const file = event.target.files[0];
                                            if (file) {
                                                setData('store_logo', file);
                                                setLogoPreview(URL.createObjectURL(file));
                                            }
                                        }}
                                    />
                                </Field>
                            </div>

                            <div className="space-y-4 lg:flex-1">
                                <Field label={t('settings.storeProfile.storeName')} error={errors.store_name}>
                                    <Input
                                        value={data.store_name}
                                        onChange={(event) => setData('store_name', event.target.value)}
                                        placeholder={t('settings.storeProfile.storeNamePlaceholder')}
                                    />
                                </Field>
                                <Field label={t('settings.storeProfile.fullAddress')} error={errors.store_address}>
                                    <Textarea
                                        value={data.store_address}
                                        onChange={(event) => setData('store_address', event.target.value)}
                                        rows={3}
                                    />
                                </Field>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field label={t('settings.storeProfile.city')} error={errors.store_city}>
                                        <Input
                                            value={data.store_city}
                                            onChange={(event) => setData('store_city', event.target.value)}
                                            placeholder={t('settings.storeProfile.cityPlaceholder')}
                                        />
                                    </Field>
                                    <Field label={t('settings.storeProfile.phone')} error={errors.store_phone}>
                                        <Input
                                            value={data.store_phone}
                                            onChange={(event) => setData('store_phone', event.target.value)}
                                            placeholder={t('settings.storeProfile.phonePlaceholder')}
                                        />
                                    </Field>
                                </div>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <Field label={t('common.labels.email')} error={errors.store_email}>
                                        <Input
                                            type="email"
                                            value={data.store_email}
                                            onChange={(event) => setData('store_email', event.target.value)}
                                            placeholder={t('settings.storeProfile.emailPlaceholder')}
                                        />
                                    </Field>
                                    <Field label={t('settings.storeProfile.websiteSocial')} error={errors.store_website}>
                                        <Input
                                            value={data.store_website}
                                            onChange={(event) => setData('store_website', event.target.value)}
                                            placeholder={t('settings.storeProfile.websitePlaceholder')}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </div>

                        <div className="border-t border-[var(--m-border)] pt-6">
                            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[var(--m-text)]">
                                <IconReceiptTax size={20} className="text-[var(--m-accent)]" aria-hidden="true" />
                                {t('settings.storeProfile.taxLegal')}
                            </h2>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Field label={t('settings.storeProfile.npwpLabel')} error={errors.store_npwp}>
                                    <Input
                                        value={data.store_npwp}
                                        onChange={(event) => setData('store_npwp', event.target.value)}
                                        placeholder={t('settings.storeProfile.npwpPlaceholder')}
                                    />
                                </Field>
                                <Field label={t('settings.storeProfile.nib')} error={errors.store_nib}>
                                    <Input
                                        value={data.store_nib}
                                        onChange={(event) => setData('store_nib', event.target.value)}
                                        placeholder={t('settings.storeProfile.nibDescription')}
                                    />
                                </Field>
                            </div>
                            <div className="mt-4">
                                <Field
                                    label={t('settings.storeProfile.defaultTaxRate')}
                                    error={errors.tax_default_rate}
                                    hint={t('settings.storeProfile.defaultTaxRateHint')}
                                >
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={data.tax_default_rate}
                                        onChange={(event) => setData('tax_default_rate', event.target.value)}
                                        placeholder="11.00"
                                    />
                                </Field>
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-[var(--m-border)] pt-4">
                            <Button type="submit" loading={processing}>
                                <IconDeviceFloppy size={18} aria-hidden="true" />
                                {processing ? t('common.buttons.saving') : t('settings.storeProfile.saveProfile')}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </>
    );
}

Store.layout = (page) => <DashboardLayout children={page} />;