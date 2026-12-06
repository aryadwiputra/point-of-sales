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
            toast.success("Printer terhubung");
        } catch (e) {
            toast.error((e as { message?: string }).message || "Gagal menghubungkan printer");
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
                    created_at: new Date().toLocaleString("id-ID"),
                    items: [{ qty: 1, name: "Produk Uji Cetak", price: 1000 }],
                    money: (v) => `Rp${Number(v || 0).toLocaleString("id-ID")}`,
                    subtotal: 1000,
                    discount_total: 0,
                    tax_total: 0,
                    shipping_cost: 0,
                    grand_total: 1000,
                    payment_method_label: "Tunai",
                    cash_received: 1000,
                    change: 0,
                },
                data.printer_paper_size
            );
            toast.success("Test print terkirim");
        } catch (e) {
            toast.error((e as { message?: string }).message || "Gagal test print");
        } finally {
            setPrinterBusy(false);
        }
    };

    const handleKickDrawer = async () => {
        setPrinterBusy(true);
        try {
            await kickDrawer();
            toast.success("Drawer dikick");
        } catch (e) {
            toast.error((e as { message?: string }).message || "Gagal kick drawer");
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
            onSuccess: () => toast.success("Pengaturan printer disimpan"),
            onError: () => toast.error("Gagal menyimpan"),
        });
    };

    return (
        <>
            <Head title="Pengaturan Printer" />
            <div className="space-y-6">
                <PageHeader
                    title="Pengaturan Printer"
                    description="Atur printer thermal untuk cetak struk otomatis"
                />

                <form onSubmit={submit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 max-w-lg">
                    <Field label="Ukuran Kertas" error={errors.printer_paper_size}>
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
                        label="Cetak otomatis setelah transaksi"
                    />

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                        <p className="text-sm text-slate-500">Printer thermal terhubung via WebUSB (Chrome/Edge)</p>
                        <div className="flex flex-wrap gap-2">
                            {!printerConnected ? (
                                <Button
                                    variant="secondary"
                                    onClick={handleConnect}
                                    disabled={printerBusy}
                                    className="text-primary-600"
                                >
                                    Hubungkan Printer
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        variant="secondary"
                                        onClick={handleTestPrint}
                                        disabled={printerBusy}
                                        className="text-primary-600"
                                    >
                                        Test Print
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={handleKickDrawer}
                                        disabled={printerBusy}
                                    >
                                        Buka Laci (Kick)
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={handleDisconnect}
                                        className="text-danger-600"
                                    >
                                        Putuskan
                                    </Button>
                                </>
                            )}
                        </div>
                        <Button type="submit" disabled={processing} loading={processing}>
                            {processing ? t("common.buttons.saving") : "Simpan Pengaturan"}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

Printer.layout = (page) => <DashboardLayout children={page} />;