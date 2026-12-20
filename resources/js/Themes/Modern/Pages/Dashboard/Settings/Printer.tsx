import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, useForm } from '@inertiajs/react';
import toast from 'react-hot-toast';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Radio from '@/Themes/Modern/Components/UI/Radio';
import Select from '@/Themes/Modern/Components/UI/Select';
import Switch from '@/Themes/Modern/Components/UI/Switch';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import {
    requestPrinter,
    disconnectPrinter,
    printReceipt,
    kickDrawer,
} from '@/Utils/escpos';

export default function Printer({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        printer_auto_print: settings.printer_auto_print || false,
        printer_paper_size: settings.printer_paper_size || '80mm',
        printer_mode: settings.printer_mode || 'usb',
        printer_host: settings.printer_host || '',
        printer_port: settings.printer_port || 9100,
    });
    const [printerConnected, setPrinterConnected] = useState(false);
    const [printerBusy, setPrinterBusy] = useState(false);

    const isNetwork = data.printer_mode === 'network';

    const handleConnect = async () => {
        setPrinterBusy(true);
        try {
            await requestPrinter();
            setPrinterConnected(true);
            toast.success(t('settings.printer.connected'));
        } catch (error) {
            toast.error((error as { message?: string }).message || t('settings.printer.connectFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleTestPrint = async () => {
        setPrinterBusy(true);
        try {
            await printReceipt(
                {
                    store_name: 'TEST PRINT',
                    invoice: 'TEST-001',
                    created_at: formatDateTime(new Date(), { dateStyle: 'short', timeStyle: 'short' }),
                    items: [{ qty: 1, name: t('settings.printer.testProductName'), price: 1000 }],
                    money: (value) => formatCurrency(value),
                    subtotal: 1000,
                    discount_total: 0,
                    tax_total: 0,
                    shipping_cost: 0,
                    grand_total: 1000,
                    payment_method_label: t('transactions.paymentMethods.cash'),
                    cash_received: 1000,
                    change: 0,
                },
                data.printer_paper_size,
            );
            toast.success(t('settings.printer.testSent'));
        } catch (error) {
            toast.error((error as { message?: string }).message || t('settings.printer.testFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleKickDrawer = async () => {
        setPrinterBusy(true);
        try {
            await kickDrawer();
            toast.success(t('settings.printer.drawerKicked'));
        } catch (error) {
            toast.error((error as { message?: string }).message || t('settings.printer.drawerFailed'));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleDisconnect = async () => {
        await disconnectPrinter();
        setPrinterConnected(false);
    };

    const submit = (event) => {
        event.preventDefault();

        post(route('settings.printer.update'), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('settings.printer.saved')),
            onError: () => toast.error(t('common.messages.saveFailed')),
        });
    };

    return (
        <>
            <Head title={t('settings.printer.title')} />

            <div className="max-w-lg space-y-6">
                <PageHeader title={t('settings.printer.title')} description={t('settings.printer.subtitle')} />

                <Card bodyClassName="space-y-6 p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <Field label={t('settings.printer.paperSize')} error={errors.printer_paper_size}>
                            <Select
                                value={data.printer_paper_size}
                                onChange={(event) => setData('printer_paper_size', event.target.value)}
                                className="h-11"
                            >
                                <option value="80mm">80 mm</option>
                                <option value="58mm">58 mm</option>
                            </Select>
                        </Field>

                        <Switch
                            checked={data.printer_auto_print}
                            onChange={(event) => setData('printer_auto_print', event.target.checked)}
                            label={t('settings.printer.autoPrintDescription')}
                        />

                        <Field label={t('settings.printer.mode')} error={errors.printer_mode}>
                            <div className="grid grid-cols-2 gap-2">
                                <label
                                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${
                                        !isNetwork
                                            ? 'border-[var(--m-accent)] bg-[var(--m-accent-soft)]/40'
                                            : 'border-[var(--m-border)]'
                                    }`}
                                >
                                    <Radio
                                        type="radio"
                                        name="printer_mode"
                                        checked={!isNetwork}
                                        onChange={() => setData('printer_mode', 'usb')}
                                        className="mt-0.5"
                                    />
                                    <span>
                                        <span className="font-medium text-[var(--m-text)]">{t('settings.printer.modeUsb')}</span>
                                        <span className="block text-xs text-[var(--m-muted)]">{t('settings.printer.modeUsbHint')}</span>
                                    </span>
                                </label>
                                <label
                                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${
                                        isNetwork
                                            ? 'border-[var(--m-accent)] bg-[var(--m-accent-soft)]/40'
                                            : 'border-[var(--m-border)]'
                                    }`}
                                >
                                    <Radio
                                        type="radio"
                                        name="printer_mode"
                                        checked={isNetwork}
                                        onChange={() => setData('printer_mode', 'network')}
                                        className="mt-0.5"
                                    />
                                    <span>
                                        <span className="font-medium text-[var(--m-text)]">{t('settings.printer.modeNetwork')}</span>
                                        <span className="block text-xs text-[var(--m-muted)]">{t('settings.printer.modeNetworkHint')}</span>
                                    </span>
                                </label>
                            </div>
                        </Field>

                        {isNetwork && (
                            <div className="grid grid-cols-3 gap-3">
                                <Field className="col-span-2" label={t('settings.printer.host')} error={errors.printer_host}>
                                    <Input
                                        value={data.printer_host}
                                        onChange={(event) => setData('printer_host', event.target.value)}
                                        placeholder="192.168.1.50"
                                    />
                                </Field>
                                <Field label={t('settings.printer.port')} error={errors.printer_port}>
                                    <Input
                                        type="number"
                                        min="1"
                                        max="65535"
                                        value={data.printer_port}
                                        onChange={(event) => setData('printer_port', event.target.value)}
                                    />
                                </Field>
                            </div>
                        )}

                        <div className="space-y-3 border-t border-[var(--m-border)] pt-4">
                            <p className="text-sm text-[var(--m-muted)]">
                                {isNetwork ? t('settings.printer.networkNote') : t('settings.printer.webusbNote')}
                            </p>
                            {!isNetwork && (
                                <div className="flex flex-wrap gap-2">
                                    {!printerConnected ? (
                                        <Button variant="secondary" onClick={handleConnect} disabled={printerBusy}>
                                            {t('settings.printer.connectPrinter')}
                                        </Button>
                                    ) : (
                                        <>
                                            <Button variant="secondary" onClick={handleTestPrint} disabled={printerBusy}>
                                                {t('settings.printer.testPrint')}
                                            </Button>
                                            <Button variant="secondary" onClick={handleKickDrawer} disabled={printerBusy}>
                                                {t('settings.printer.openDrawer')}
                                            </Button>
                                            <Button variant="secondary" onClick={handleDisconnect} className="text-[var(--m-danger)]">
                                                {t('settings.printer.disconnect')}
                                            </Button>
                                        </>
                                    )}
                                </div>
                            )}
                            <Button type="submit" loading={processing}>
                                {processing ? t('common.buttons.saving') : t('settings.genericSaveSettings')}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </>
    );
}

Printer.layout = (page) => <DashboardLayout children={page} />;