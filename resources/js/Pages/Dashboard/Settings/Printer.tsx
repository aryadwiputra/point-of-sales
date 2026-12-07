import { useState } from "react";
import { useTranslation } from "react-i18next";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm } from "@inertiajs/react";
import toast from "react-hot-toast";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import PageHeader from "@/Components/UI/PageHeader";
import Select from "@/Components/UI/Select";
import Switch from "@/Components/UI/Switch";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import {
    requestPrinter,
    disconnectPrinter,
    printReceipt,
    kickDrawer,
} from "@/Utils/escpos";

export default function Printer({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        printer_auto_print: settings.printer_auto_print || false,
        printer_paper_size: settings.printer_paper_size || "80mm",
    });
    const [printerConnected, setPrinterConnected] = useState(false);
    const [printerBusy, setPrinterBusy] = useState(false);

    const handleConnect = async () => {
        setPrinterBusy(true);
        try {
            await requestPrinter();
            setPrinterConnected(true);
            toast.success(t("settings.printer.connected"));
        } catch (e) {
            toast.error((e as { message?: string }).message || t("settings.printer.connectFailed"));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleTestPrint = async () => {
        setPrinterBusy(true);
        try {
            await printReceipt(
                {
                    store_name: "TEST PRINT",
                    invoice: "TEST-001",
                    created_at: formatDateTime(new Date(), {
                        dateStyle: "short",
                        timeStyle: "short",
                    }),
                    items: [{ qty: 1, name: t("settings.printer.testProductName"), price: 1000 }],
                    money: (v) => formatCurrency(v),
                    subtotal: 1000,
                    discount_total: 0,
                    tax_total: 0,
                    shipping_cost: 0,
                    grand_total: 1000,
                    payment_method_label: t("transactions.paymentMethods.cash"),
                    cash_received: 1000,
                    change: 0,
                },
                data.printer_paper_size
            );
            toast.success(t("settings.printer.testSent"));
        } catch (e) {
            toast.error((e as { message?: string }).message || t("settings.printer.testFailed"));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleKickDrawer = async () => {
        setPrinterBusy(true);
        try {
            await kickDrawer();
            toast.success(t("settings.printer.drawerKicked"));
        } catch (e) {
            toast.error((e as { message?: string }).message || t("settings.printer.drawerFailed"));
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleDisconnect = async () => {
        await disconnectPrinter();
        setPrinterConnected(false);
    };

    const submit = (e) => {
        e.preventDefault();
        post(route("settings.printer.update"), {
            preserveScroll: true,
            onSuccess: () => toast.success(t("settings.printer.saved")),
            onError: () => toast.error(t("common.messages.saveFailed")),
        });
    };

    return (
        <>
            <Head title={t("settings.printer.title")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("settings.printer.title")}
                    description={t("settings.printer.subtitle")}
                />

                <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 max-w-lg">
                    <Field label={t("settings.printer.paperSize")} error={errors.printer_paper_size}>
                        <Select
                            value={data.printer_paper_size}
                            onChange={(e) => setData("printer_paper_size", e.target.value)}
                            className="h-11"
                        >
                            <option value="80mm">80 mm</option>
                            <option value="58mm">58 mm</option>
                        </Select>
                    </Field>

                    <Switch
                        checked={data.printer_auto_print}
                        onChange={(e) => setData("printer_auto_print", e.target.checked)}
                        label={t("settings.printer.autoPrintDescription")}
                    />

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                        <p className="text-sm text-slate-500">{t("settings.printer.webusbNote")}</p>
                        <div className="flex flex-wrap gap-2">
                            {!printerConnected ? (
                                <Button
                                    variant="secondary"
                                    onClick={handleConnect}
                                    disabled={printerBusy}
                                    className="text-primary-600"
                                >{t("settings.printer.connectPrinter")}</Button>
                            ) : (
                                <>
                                    <Button
                                        variant="secondary"
                                        onClick={handleTestPrint}
                                        disabled={printerBusy}
                                        className="text-primary-600"
                                    >{t("settings.printer.testPrint")}</Button>
                                    <Button
                                        variant="secondary"
                                        onClick={handleKickDrawer}
                                        disabled={printerBusy}
                                    >{t("settings.printer.openDrawer")}</Button>
                                    <Button
                                        variant="secondary"
                                        onClick={handleDisconnect}
                                        className="text-danger-600"
                                    >{t("settings.printer.disconnect")}</Button>
                                </>
                            )}
                        </div>
                        <Button type="submit" disabled={processing} loading={processing}>
                            {processing ? t("common.buttons.saving") : t("settings.genericSaveSettings")}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Printer.layout = (page) => <DashboardLayout children={page} />;