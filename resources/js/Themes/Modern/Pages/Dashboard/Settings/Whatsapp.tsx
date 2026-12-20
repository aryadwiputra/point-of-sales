import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { get, post as httpPost } from '@/Services/http';
import { IconPlugConnected, IconPlugConnectedX } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

export default function Whatsapp({ settings, waStatus }) {
    const { t } = useTranslation();
    const { data, setData, post, processing } = useForm({
        wa_service_url: settings.wa_service_url || '',
        wa_enabled: settings.wa_enabled || false,
        wa_auto_reminder: settings.wa_auto_reminder || false,
        wa_auto_invoice: settings.wa_auto_invoice || false,
    });

    const [status, setStatus] = useState(waStatus || { connected: false, phone: null, qr: null, starting: false });
    const [polling, setPolling] = useState(false);
    const [testNumber, setTestNumber] = useState('');

    useEffect(() => {
        let interval;

        if (polling || status.starting) {
            interval = setInterval(() => {
                fetchStatus();
            }, 3000);
        }

        return () => clearInterval(interval);
    }, [polling, status.starting]);

    const fetchStatus = async () => {
        try {
            const response = await get(route('settings.whatsapp.status'));
            setStatus(response.data);
            if (response.data.connected) {
                setPolling(false);
            }
        } catch {
            return;
        }
    };

    const handleConnect = async () => {
        try {
            await post(route('settings.whatsapp.start'));
            setPolling(true);
            setStatus((current) => ({ ...current, starting: true }));
        } catch {
            toast.error(t('settings.whatsapp.connectFailed'));
        }
    };

    const handleDisconnect = async () => {
        try {
            await post(route('settings.whatsapp.disconnect'));
            setStatus({ connected: false, phone: null, qr: null, starting: false });
            toast.success(t('settings.whatsapp.disconnected'));
        } catch {
            toast.error(t('settings.whatsapp.disconnectFailed'));
        }
    };

    const handleSave = (event) => {
        event.preventDefault();

        post(route('settings.whatsapp.update'), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.whatsapp.saved')),
            onError: () => toast.error(t('common.messages.saveFailed')),
        });
    };

    const handleTest = async () => {
        if (!testNumber) {
            return toast.error(t('settings.whatsapp.enterTarget'));
        }

        try {
            await httpPost(route('settings.whatsapp.test'), { target: testNumber });
            toast.success(t('settings.whatsapp.testSent'));
        } catch {
            toast.error(t('settings.whatsapp.sendFailed'));
        }
    };

    return (
        <>
            <Head title={t('settings.whatsapp.title')} />

            <div className="max-w-lg space-y-6">
                <PageHeader title={t('settings.whatsapp.gatewayTitle')} description={t('settings.whatsapp.description')} />

                <Card bodyClassName="p-6">
                    <div className="mb-4 flex items-center gap-3">
                        <div
                            className={`h-3 w-3 rounded-full ${
                                status.connected
                                    ? 'bg-[var(--m-success)]'
                                    : status.starting
                                      ? 'animate-pulse bg-[var(--m-warning)]'
                                      : 'bg-[var(--m-border-strong)]'
                            }`}
                        />
                        <span className="font-medium text-[var(--m-text)]">
                            {status.connected
                                ? `${t('settings.whatsapp.connectedLabel')} (${status.phone})`
                                : status.starting
                                  ? t('settings.whatsapp.status.connecting')
                                  : t('settings.whatsapp.status.disconnected')}
                        </span>
                    </div>

                    {status.qr && !status.connected && (
                        <div className="mb-4 text-center">
                            <img src={status.qr} alt={t('settings.whatsapp.qrCode')} className="mx-auto h-48 w-48" />
                            <p className="mt-2 text-xs text-[var(--m-muted)]">{t('settings.whatsapp.scanInstructions')}</p>
                        </div>
                    )}

                    {!status.connected && (
                        <Button onClick={handleConnect} disabled={processing || status.starting}>
                            <IconPlugConnected size={18} aria-hidden="true" />
                            {status.starting ? t('settings.whatsapp.status.connecting') : t('settings.whatsapp.connectWhatsApp')}
                        </Button>
                    )}
                    {status.connected && (
                        <Button variant="danger" onClick={handleDisconnect} disabled={processing}>
                            <IconPlugConnectedX size={18} aria-hidden="true" />
                            {t('settings.whatsapp.disconnectConnection')}
                        </Button>
                    )}
                </Card>

                <Card bodyClassName="space-y-6 p-6">
                    <form onSubmit={handleSave} className="space-y-6">
                        <Field
                            label={t('settings.whatsapp.serviceUrlLabel')}
                            hint={t('settings.whatsapp.serviceUrlHint')}
                        >
                            <Input
                                type="text"
                                value={data.wa_service_url}
                                onChange={(event) => setData('wa_service_url', event.target.value)}
                                className="h-11"
                                placeholder={t('settings.whatsapp.urlPlaceholder')}
                            />
                        </Field>

                        <Switch
                            checked={data.wa_enabled}
                            onChange={(event) => setData('wa_enabled', event.target.checked)}
                            label={t('settings.whatsapp.enableGateway')}
                        />

                        <div className="border-t border-[var(--m-border)] pt-4">
                            <h3 className="mb-3 text-sm font-semibold text-[var(--m-text)]">{t('settings.whatsapp.autoSend')}</h3>
                            <div className="space-y-2">
                                <Switch
                                    checked={data.wa_auto_reminder}
                                    onChange={(event) => setData('wa_auto_reminder', event.target.checked)}
                                    label={t('settings.whatsapp.reminderDescription')}
                                />
                                <Switch
                                    checked={data.wa_auto_invoice}
                                    onChange={(event) => setData('wa_auto_invoice', event.target.checked)}
                                    label={t('settings.whatsapp.invoiceDescription')}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-[var(--m-border)] pt-4">
                            <Button type="submit" loading={processing}>
                                {t('settings.whatsapp.saveSettings')}
                            </Button>
                        </div>
                    </form>
                </Card>

                {status.connected && (
                    <Card title={t('settings.whatsapp.testSend')} bodyClassName="p-6">
                        <div className="flex items-end gap-2">
                            <Field label={t('settings.whatsapp.targetNumber')} className="flex-1">
                                <Input
                                    type="text"
                                    value={testNumber}
                                    onChange={(event) => setTestNumber(event.target.value)}
                                    placeholder={t('settings.storeProfile.phonePlaceholder')}
                                    className="h-11"
                                />
                            </Field>
                            <Button onClick={handleTest} disabled={processing}>
                                {t('common.buttons.send')}
                            </Button>
                        </div>
                    </Card>
                )}
            </div>
        </>
    );
}

Whatsapp.layout = (page) => <DashboardLayout children={page} />;