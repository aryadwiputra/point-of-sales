import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, useForm } from "@inertiajs/react";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Switch from "@/Components/UI/Switch";
import { get, post as httpPost } from "@/Services/http";
import { IconPlugConnected, IconPlugConnectedX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Whatsapp({ settings, waStatus }) {
    const { t } = useTranslation();
    const { data, setData, post, processing } = useForm({
        wa_service_url: settings.wa_service_url || "",
        wa_enabled: settings.wa_enabled || false,
        wa_auto_reminder: settings.wa_auto_reminder || false,
        wa_auto_invoice: settings.wa_auto_invoice || false,
    });

    const [status, setStatus] = useState(waStatus || { connected: false, phone: null, qr: null, starting: false });
    const [polling, setPolling] = useState(false);
    const [testNumber, setTestNumber] = useState("");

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
            const res = await get(route("settings.whatsapp.status"));
            setStatus(res.data);
            if (res.data.connected) setPolling(false);
        } catch {
            return;
        }
    };

    const handleConnect = async () => {
        try {
            await post(route("settings.whatsapp.start"));
            setPolling(true);
            setStatus((s) => ({ ...s, starting: true }));
        } catch (e) {
            toast.error(t("settings.whatsapp.connectFailed"));
        }
    };

    const handleDisconnect = async () => {
        try {
            await post(route("settings.whatsapp.disconnect"));
            setStatus({ connected: false, phone: null, qr: null, starting: false });
            toast.success(t("settings.whatsapp.disconnected"));
        } catch (e) {
            toast.error(t("settings.whatsapp.disconnectFailed"));
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        post(route("settings.whatsapp.update"), {
            preserveScroll: true,
            onSuccess: () => toast.success(t("settings.whatsapp.saved")),
            onError: () => toast.error(t("common.messages.saveFailed")),
        });
    };

    const handleTest = async () => {
        if (!testNumber) return toast.error(t("settings.whatsapp.enterTarget"));
        try {
            await httpPost(route("settings.whatsapp.test"), { target: testNumber });
            toast.success(t("settings.whatsapp.testSent"));
        } catch (e) {
            toast.error(t("settings.whatsapp.sendFailed"));
        }
    };

    return (
        <>
            <Head title={t("settings.whatsapp.title")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("settings.whatsapp.gatewayTitle")}
                    description={t("settings.whatsapp.description")}
                />

                {/* Status Card */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 max-w-lg">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`w-3 h-3 rounded-full ${status.connected ? "bg-success-500" : status.starting ? "bg-warning-400 animate-pulse" : "bg-slate-300"}`} />
                        <span className="font-medium text-slate-800 dark:text-white">
                            {status.connected
                                ? `Terhubung (${status.phone})`
                                : status.starting
                                    ? t("settings.whatsapp.status.connecting")
                                    : t("settings.whatsapp.status.disconnected")}
                        </span>
                    </div>

                    {status.qr && !status.connected && (
                        <div className="mb-4 text-center">
                            <img src={status.qr} alt={t("settings.whatsapp.qrCode")} className="mx-auto w-48 h-48" />
                            <p className="text-xs text-slate-400 mt-2">{t("settings.whatsapp.scanInstructions")}</p>
                        </div>
                    )}

                    {!status.connected && (
                        <Button onClick={handleConnect} disabled={processing || status.starting}>
                            <IconPlugConnected size={18} />
                            {status.starting ? t("settings.whatsapp.status.connecting") : t("settings.whatsapp.connectWhatsApp")}
                        </Button>
                    )}
                    {status.connected && (
                        <Button variant="danger" onClick={handleDisconnect} disabled={processing}>
                            <IconPlugConnectedX size={18} />{t("settings.whatsapp.disconnectConnection")}</Button>
                    )}
                </div>

                {/* Settings Form */}
                <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 max-w-lg">
                    <Field
                        label={t("settings.whatsapp.serviceUrlLabel")}
                        hint={t("settings.whatsapp.serviceUrlHint")}
                    >
                        <Input
                            type="text"
                            value={data.wa_service_url}
                            onChange={(e) => setData("wa_service_url", e.target.value)}
                            className="h-11"
                            placeholder={t("settings.whatsapp.urlPlaceholder")}
                        />
                    </Field>

                    <Switch
                        checked={data.wa_enabled}
                        onChange={(e) => setData("wa_enabled", e.target.checked)}
                        label={t("settings.whatsapp.enableGateway")}
                    />

                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">{t("settings.whatsapp.autoSend")}</h3>
                        <div className="space-y-2">
                            <Switch
                                checked={data.wa_auto_reminder}
                                onChange={(e) => setData("wa_auto_reminder", e.target.checked)}
                                label={t("settings.whatsapp.reminderDescription")}
                            />
                            <Switch
                                checked={data.wa_auto_invoice}
                                onChange={(e) => setData("wa_auto_invoice", e.target.checked)}
                                label={t("settings.whatsapp.invoiceDescription")}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button type="submit" disabled={processing} loading={processing}>{t("settings.whatsapp.saveSettings")}</Button>
                    </div>
                </form>

                {/* Test Send */}
                {status.connected && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 max-w-lg">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">{t("settings.whatsapp.testSend")}</h3>
                        <div className="flex items-end gap-2">
                            <Field label={t("settings.whatsapp.targetNumber")} className="flex-1">
                                <Input
                                    type="text"
                                    value={testNumber}
                                    onChange={(e) => setTestNumber(e.target.value)}
                                    placeholder={t("settings.storeProfile.phonePlaceholder")}
                                    className="h-11"
                                />
                            </Field>
                            <Button onClick={handleTest} disabled={processing}>{t("common.buttons.send")}</Button>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Whatsapp.layout = (page) => <DashboardLayout children={page} />;