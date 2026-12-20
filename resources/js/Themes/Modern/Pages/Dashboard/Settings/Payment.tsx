import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Head, useForm, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Button from '@/Themes/Modern/Components/UI/Button';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import Select from '@/Themes/Modern/Components/UI/Select';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { IconCash, IconCreditCard, IconDeviceFloppy } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';

type PaymentSettingSource = {
    source: string;
    configured: boolean;
    managed_by_environment: boolean;
    masked: string | null;
};

type PaymentSetting = {
    default_gateway: string;
    bank_transfer_enabled: boolean;
    midtrans_enabled: boolean;
    midtrans_client_key: string | null;
    midtrans_production: boolean;
    xendit_enabled: boolean;
    xendit_public_key: string | null;
    xendit_production: boolean;
};

export default function Payment({
    setting,
    paymentSettingSources = {},
    supportedGateways = [],
    webhookUrls = {},
    webhookWarnings = [],
}: {
    setting: PaymentSetting;
    paymentSettingSources?: Record<string, PaymentSettingSource>;
    supportedGateways?: { value: string; label: string }[];
    webhookUrls?: Record<string, string>;
    webhookWarnings?: string[];
}) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const canUpdatePaymentSettings = can('payment-settings-update');

    const { data, setData, put, errors, processing } = useForm({
        default_gateway: setting?.default_gateway ?? 'cash',
        bank_transfer_enabled: setting?.bank_transfer_enabled ?? false,
        midtrans_enabled: setting?.midtrans_enabled ?? false,
        midtrans_server_key: '',
        midtrans_client_key: setting?.midtrans_client_key ?? '',
        midtrans_production: setting?.midtrans_production ?? false,
        xendit_enabled: setting?.xendit_enabled ?? false,
        xendit_secret_key: '',
        xendit_public_key: setting?.xendit_public_key ?? '',
        xendit_callback_token: '',
        xendit_production: setting?.xendit_production ?? false,
    });

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    const handleSubmit = (event) => {
        event.preventDefault();

        put(route('settings.payments.update'), { preserveScroll: true });
    };

    const isGatewaySelectable = (gateway) => {
        if (gateway === 'cash') {
            return true;
        }

        if (gateway === 'midtrans') {
            return data.midtrans_enabled;
        }

        if (gateway === 'xendit') {
            return data.xendit_enabled;
        }

        return false;
    };

    const renderSecretHint = (field, keepMessage) => {
        const source = paymentSettingSources?.[field];

        if (!source) {
            return null;
        }

        if (source.managed_by_environment) {
            return (
                <p className="text-xs text-[var(--m-warning)]">{t('settings.payment.managedByEnv')}</p>
            );
        }

        if (source.configured) {
            return (
                <p className="text-xs text-[var(--m-muted)]">
                    {t('settings.payment.savedPrefix')}
                    <span className="font-medium">{source.masked}</span>. {keepMessage}
                </p>
            );
        }

        return null;
    };

    return (
        <>
            <Head title={t('settings.payment.pageTitle')} />

            <div className="max-w-3xl space-y-6">
                <PageHeader
                    title={t('settings.payment.gatewayTitle')}
                    description={t('settings.payment.description')}
                />

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card bodyClassName="p-6">
                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                            <IconCash size={18} aria-hidden="true" />
                            {t('settings.payment.defaultGateway')}
                        </h3>
                        <p className="mb-4 text-sm text-[var(--m-muted)]">{t('settings.payment.defaultGatewayHint')}</p>
                        {!canUpdatePaymentSettings && (
                            <div className="mb-4 rounded-xl border border-[var(--m-warning-soft)] bg-[var(--m-warning-soft)] px-4 py-3 text-sm text-[var(--m-warning)]">
                                {t('settings.payment.viewOnlyHint')}
                            </div>
                        )}
                        <Field label={t('settings.payment.selectGateway')} error={errors?.default_gateway}>
                            <Select
                                value={data.default_gateway}
                                onChange={(event) => setData('default_gateway', event.target.value)}
                                disabled={!canUpdatePaymentSettings}
                                className="h-11"
                            >
                                {supportedGateways.map((gateway) => (
                                    <option key={gateway.value} value={gateway.value} disabled={!isGatewaySelectable(gateway.value)}>
                                        {gateway.label}
                                        {!isGatewaySelectable(gateway.value) && ` (${t('settings.payment.inactiveSuffix')})`}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </Card>

                    <Card bodyClassName="p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-[var(--m-text)]">🏦 {t('settings.payment.bankTransferTitle')}</h3>
                            <Switch
                                checked={data.bank_transfer_enabled}
                                onChange={(event) => setData('bank_transfer_enabled', event.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={data.bank_transfer_enabled ? t('common.labels.active') : t('common.labels.inactive')}
                            />
                        </div>
                        <p className="mb-4 text-sm text-[var(--m-muted)]">{t('settings.payment.manualTransferHint')}</p>
                        <a
                            href={route('settings.bank-accounts.index')}
                            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--m-accent)] hover:underline"
                        >
                            {t('settings.payment.manageBankAccounts')}
                        </a>
                    </Card>

                    <Card bodyClassName="p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                                💳 {t('settings.payment.midtransSnap')}
                            </h3>
                            <Switch
                                checked={data.midtrans_enabled}
                                onChange={(event) => setData('midtrans_enabled', event.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={data.midtrans_enabled ? t('common.labels.active') : t('common.labels.inactive')}
                            />
                        </div>
                        <div className={`space-y-4 ${data.midtrans_enabled ? '' : 'pointer-events-none opacity-50'}`}>
                            <div className="grid gap-4 md:grid-cols-2">
                                <Field label={t('settings.payment.midtrans.serverKey')} error={errors?.midtrans_server_key}>
                                    <Input
                                        type="password"
                                        value={data.midtrans_server_key}
                                        onChange={(event) => setData('midtrans_server_key', event.target.value)}
                                        placeholder={
                                            paymentSettingSources?.midtrans_server_key?.configured
                                                ? t('settings.payment.keepCurrentValue')
                                                : 'SB-Mid-server-xxx'
                                        }
                                        disabled={
                                            !canUpdatePaymentSettings ||
                                            paymentSettingSources?.midtrans_server_key?.managed_by_environment
                                        }
                                    />
                                </Field>
                                <Field label={t('settings.payment.midtrans.clientKey')} error={errors?.midtrans_client_key}>
                                    <Input
                                        type="text"
                                        value={data.midtrans_client_key}
                                        onChange={(event) => setData('midtrans_client_key', event.target.value)}
                                        placeholder={t('settings.payment.clientKeyPlaceholder')}
                                        disabled={!canUpdatePaymentSettings}
                                    />
                                </Field>
                            </div>
                            {renderSecretHint('midtrans_server_key', t('settings.payment.keepSecret'))}
                            <Switch
                                checked={data.midtrans_production}
                                onChange={(event) => setData('midtrans_production', event.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={t('settings.payment.productionMode')}
                            />
                        </div>
                    </Card>

                    <Card bodyClassName="p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                                <IconCreditCard size={18} aria-hidden="true" />
                                {t('settings.payment.xenditInvoice')}
                            </h3>
                            <Switch
                                checked={data.xendit_enabled}
                                onChange={(event) => setData('xendit_enabled', event.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={data.xendit_enabled ? t('common.labels.active') : t('common.labels.inactive')}
                            />
                        </div>
                        <div className={`space-y-4 ${data.xendit_enabled ? '' : 'pointer-events-none opacity-50'}`}>
                            <div className="grid gap-4 md:grid-cols-2">
                                <Field label={t('settings.payment.xendit.secretKey')} error={errors?.xendit_secret_key}>
                                    <Input
                                        type="password"
                                        value={data.xendit_secret_key}
                                        onChange={(event) => setData('xendit_secret_key', event.target.value)}
                                        placeholder={
                                            paymentSettingSources?.xendit_secret_key?.configured
                                                ? t('settings.payment.keepCurrentValue')
                                                : 'xnd_development_xxx'
                                        }
                                        disabled={
                                            !canUpdatePaymentSettings ||
                                            paymentSettingSources?.xendit_secret_key?.managed_by_environment
                                        }
                                    />
                                </Field>
                                <Field label={t('settings.payment.xendit.publicKey')} error={errors?.xendit_public_key}>
                                    <Input
                                        type="text"
                                        value={data.xendit_public_key}
                                        onChange={(event) => setData('xendit_public_key', event.target.value)}
                                        placeholder={t('settings.payment.publicKeyPlaceholder')}
                                        disabled={!canUpdatePaymentSettings}
                                    />
                                </Field>
                            </div>
                            {renderSecretHint('xendit_secret_key', t('settings.payment.keepSecret'))}
                            <Field label={t('settings.payment.xendit.callbackToken')} error={errors?.xendit_callback_token}>
                                <Input
                                    type="password"
                                    value={data.xendit_callback_token}
                                    onChange={(event) => setData('xendit_callback_token', event.target.value)}
                                    placeholder={
                                        paymentSettingSources?.xendit_callback_token?.configured
                                            ? t('settings.payment.keepCurrentValue')
                                            : 'xendit-callback-token'
                                    }
                                    disabled={
                                        !canUpdatePaymentSettings ||
                                        paymentSettingSources?.xendit_callback_token?.managed_by_environment
                                    }
                                />
                            </Field>
                            {renderSecretHint('xendit_callback_token', t('settings.payment.keepToken'))}
                            <Switch
                                checked={data.xendit_production}
                                onChange={(event) => setData('xendit_production', event.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={t('settings.payment.productionMode')}
                            />
                        </div>
                    </Card>

                    <Card bodyClassName="p-6">
                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--m-text)]">
                            🔗 {t('settings.payment.webhookUrlsTitle')}
                        </h3>
                        <p className="mb-4 text-sm text-[var(--m-muted)]">{t('settings.payment.webhookHint')}</p>
                        {webhookWarnings.length > 0 && (
                            <div className="mb-4 space-y-2">
                                {webhookWarnings.map((warning) => (
                                    <div
                                        key={warning}
                                        className="rounded-xl border border-[var(--m-warning-soft)] bg-[var(--m-warning-soft)] px-4 py-3 text-sm text-[var(--m-warning)]"
                                    >
                                        {warning}
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="space-y-3">
                            <div className="flex items-end gap-2">
                                <Field label={t('settings.payment.midtransNotifyUrl')} className="flex-1">
                                    <Input type="text" readOnly value={webhookUrls.midtrans || ''} />
                                </Field>
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        navigator.clipboard.writeText(webhookUrls.midtrans || '');
                                        toast.success(t('settings.payment.urlCopied'));
                                    }}
                                >
                                    {t('settings.payment.copy')}
                                </Button>
                            </div>
                            <div className="flex items-end gap-2">
                                <Field label={t('settings.payment.xenditCallbackUrl')} className="flex-1">
                                    <Input type="text" readOnly value={webhookUrls.xendit || ''} />
                                </Field>
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        navigator.clipboard.writeText(webhookUrls.xendit || '');
                                        toast.success(t('settings.payment.urlCopied'));
                                    }}
                                >
                                    {t('settings.payment.copy')}
                                </Button>
                            </div>
                        </div>
                    </Card>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={processing || !canUpdatePaymentSettings} loading={processing}>
                            <IconDeviceFloppy size={18} aria-hidden="true" />
                            {processing ? t('common.buttons.saving') : t('settings.genericSaveConfig')}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Payment.layout = (page) => <DashboardLayout children={page} />;