import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Head, useForm, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Select from "@/Components/UI/Select";
import Switch from "@/Components/UI/Switch";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconCreditCard,
    IconDeviceFloppy,
    IconBrandStripe,
    IconCash,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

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
    const canUpdatePaymentSettings = can("payment-settings-update");

    const { data, setData, put, errors, processing } = useForm({
        default_gateway: setting?.default_gateway ?? "cash",
        bank_transfer_enabled: setting?.bank_transfer_enabled ?? false,
        midtrans_enabled: setting?.midtrans_enabled ?? false,
        midtrans_server_key: "",
        midtrans_client_key: setting?.midtrans_client_key ?? "",
        midtrans_production: setting?.midtrans_production ?? false,
        xendit_enabled: setting?.xendit_enabled ?? false,
        xendit_secret_key: "",
        xendit_public_key: setting?.xendit_public_key ?? "",
        xendit_callback_token: "",
        xendit_production: setting?.xendit_production ?? false,
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route("settings.payments.update"), { preserveScroll: true });
    };

    const isGatewaySelectable = (gateway) => {
        if (gateway === "cash") return true;
        if (gateway === "midtrans") return data.midtrans_enabled;
        if (gateway === "xendit") return data.xendit_enabled;
        return false;
    };

    const renderSecretHint = (field, keepMessage) => {
        const source = paymentSettingSources?.[field];

        if (!source) {
            return null;
        }

        if (source.managed_by_environment) {
            return (
                <p className="text-xs text-warning-600 dark:text-warning-400">
                    Secret dikelola oleh environment dan tidak bisa diubah dari dashboard.
                </p>
            );
        }

        if (source.configured) {
            return (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tersimpan: <span className="font-medium">{source.masked}</span>. {keepMessage}
                </p>
            );
        }

        return null;
    };

    return (
        <>
            <Head title="Pengaturan Payment" />

            <PageHeader
                className="mb-6"
                title="Pengaturan Payment Gateway"
                description="Konfigurasi metode pembayaran dan gateway"
            />

            <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
                {/* Default Gateway */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                        <IconCash size={18} />
                        Gateway Default
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Gateway pembayaran default yang digunakan kasir saat
                        membuka halaman transaksi.
                    </p>
                    {!canUpdatePaymentSettings && (
                        <div className="mb-4 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:border-warning-900/60 dark:bg-warning-950/30 dark:text-warning-300">
                            Anda hanya memiliki akses lihat. Perubahan payment settings memerlukan permission update dan konfirmasi password ulang.
                        </div>
                    )}
                    <Field label="Pilih Gateway" error={errors?.default_gateway}>
                        <Select
                            value={data.default_gateway}
                            onChange={(e) =>
                                setData("default_gateway", e.target.value)
                            }
                            disabled={!canUpdatePaymentSettings}
                            className="h-11"
                        >
                            {supportedGateways.map((gw) => (
                                <option
                                    key={gw.value}
                                    value={gw.value}
                                    disabled={!isGatewaySelectable(gw.value)}
                                >
                                    {gw.label}
                                    {!isGatewaySelectable(gw.value) &&
                                        " (nonaktif)"}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </div>

                {/* Bank Transfer */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            🏦 Transfer Bank
                        </h3>
                        <Switch
                            checked={data.bank_transfer_enabled}
                            onChange={(e) =>
                                setData(
                                    "bank_transfer_enabled",
                                    e.target.checked
                                )
                            }
                            disabled={!canUpdatePaymentSettings}
                            label={
                                data.bank_transfer_enabled
                                    ? "Aktif"
                                    : "Nonaktif"
                            }
                        />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Pembayaran manual via transfer bank. Kasir akan
                        memasukkan transaksi dengan status pending, kemudian
                        admin mengkonfirmasi setelah dana diterima.
                    </p>
                    <a
                        href={route("settings.bank-accounts.index")}
                        className="inline-flex items-center gap-2 text-sm text-primary-500 hover:text-primary-600 font-medium"
                    >
                        Kelola Rekening Bank →
                    </a>
                </div>

                {/* Midtrans */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            <IconBrandStripe size={18} />
                            Midtrans Snap
                        </h3>
                        <Switch
                            checked={data.midtrans_enabled}
                            onChange={(e) =>
                                setData("midtrans_enabled", e.target.checked)
                            }
                            disabled={!canUpdatePaymentSettings}
                            label={
                                data.midtrans_enabled ? "Aktif" : "Nonaktif"
                            }
                        />
                    </div>
                    <div
                        className={`space-y-4 ${
                            !data.midtrans_enabled
                                ? "opacity-50 pointer-events-none"
                                : ""
                        }`}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field
                                label="Server Key"
                                error={errors?.midtrans_server_key}
                            >
                                <Input
                                    type="password"
                                    value={data.midtrans_server_key}
                                    onChange={(e) =>
                                        setData(
                                            "midtrans_server_key",
                                            e.target.value
                                        )
                                    }
                                    placeholder={
                                        paymentSettingSources?.midtrans_server_key?.configured
                                            ? "Kosongkan untuk mempertahankan nilai saat ini"
                                            : "SB-Mid-server-xxx"
                                    }
                                    disabled={
                                        !canUpdatePaymentSettings ||
                                        paymentSettingSources?.midtrans_server_key?.managed_by_environment
                                    }
                                />
                            </Field>
                            <Field
                                label="Client Key"
                                error={errors?.midtrans_client_key}
                            >
                                <Input
                                    type="text"
                                    value={data.midtrans_client_key}
                                    onChange={(e) =>
                                        setData(
                                            "midtrans_client_key",
                                            e.target.value
                                        )
                                    }
                                    placeholder="SB-Mid-client-xxx"
                                    disabled={!canUpdatePaymentSettings}
                                />
                            </Field>
                        </div>
                        {renderSecretHint(
                            "midtrans_server_key",
                            "Isi ulang hanya jika ingin mengganti secret."
                        )}
                        <Switch
                            checked={data.midtrans_production}
                            onChange={(e) =>
                                setData(
                                    "midtrans_production",
                                    e.target.checked
                                )
                            }
                            disabled={!canUpdatePaymentSettings}
                            label="Mode Produksi"
                        />
                    </div>
                </div>

                {/* Xendit */}
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            <IconCreditCard size={18} />
                            Xendit Invoice
                        </h3>
                        <Switch
                            checked={data.xendit_enabled}
                            onChange={(e) =>
                                setData("xendit_enabled", e.target.checked)
                            }
                            disabled={!canUpdatePaymentSettings}
                            label={
                                data.xendit_enabled ? "Aktif" : "Nonaktif"
                            }
                        />
                    </div>
                    <div
                        className={`space-y-4 ${
                            !data.xendit_enabled
                                ? "opacity-50 pointer-events-none"
                                : ""
                        }`}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field
                                label="Secret Key"
                                error={errors?.xendit_secret_key}
                            >
                                <Input
                                    type="password"
                                    value={data.xendit_secret_key}
                                    onChange={(e) =>
                                        setData("xendit_secret_key", e.target.value)
                                    }
                                    placeholder={
                                        paymentSettingSources?.xendit_secret_key?.configured
                                            ? "Kosongkan untuk mempertahankan nilai saat ini"
                                            : "xnd_development_xxx"
                                    }
                                    disabled={
                                        !canUpdatePaymentSettings ||
                                        paymentSettingSources?.xendit_secret_key?.managed_by_environment
                                    }
                                />
                            </Field>
                            <Field
                                label="Public Key"
                                error={errors?.xendit_public_key}
                            >
                                <Input
                                    type="text"
                                    value={data.xendit_public_key}
                                    onChange={(e) =>
                                        setData("xendit_public_key", e.target.value)
                                    }
                                    placeholder="xnd_public_development_xxx"
                                    disabled={!canUpdatePaymentSettings}
                                />
                            </Field>
                        </div>
                        {renderSecretHint(
                            "xendit_secret_key",
                            "Isi ulang hanya jika ingin mengganti secret."
                        )}
                        <Field
                            label="Callback Token"
                            error={errors?.xendit_callback_token}
                        >
                            <Input
                                type="password"
                                value={data.xendit_callback_token}
                                onChange={(e) =>
                                    setData("xendit_callback_token", e.target.value)
                                }
                                placeholder={
                                    paymentSettingSources?.xendit_callback_token?.configured
                                        ? "Kosongkan untuk mempertahankan nilai saat ini"
                                        : "xendit-callback-token"
                                }
                                disabled={
                                    !canUpdatePaymentSettings ||
                                    paymentSettingSources?.xendit_callback_token?.managed_by_environment
                                }
                            />
                        </Field>
                        {renderSecretHint(
                            "xendit_callback_token",
                            "Isi ulang hanya jika ingin mengganti token."
                        )}
                        <Switch
                            checked={data.xendit_production}
                            onChange={(e) =>
                                setData(
                                    "xendit_production",
                                    e.target.checked
                                )
                            }
                            disabled={!canUpdatePaymentSettings}
                            label="Mode Produksi"
                        />
                    </div>
                </div>

                {/* Webhook URLs Info */}
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                        🔗 Webhook URLs
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Salin URL berikut dan paste ke dashboard Midtrans/Xendit
                        sebagai Notification/Callback URL.
                    </p>
                    {webhookWarnings.length > 0 && (
                        <div className="mb-4 space-y-2">
                            {webhookWarnings.map((warning) => (
                                <div
                                    key={warning}
                                    className="rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:border-warning-900/60 dark:bg-warning-950/30 dark:text-warning-300"
                                >
                                    {warning}
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="space-y-3">
                        <div className="flex items-end gap-2">
                            <Field
                                label="Midtrans Notification URL"
                                className="flex-1"
                            >
                                <Input
                                    type="text"
                                    readOnly
                                    value={webhookUrls.midtrans || ""}
                                />
                            </Field>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    navigator.clipboard.writeText(
                                        webhookUrls.midtrans || ""
                                    );
                                    toast.success("URL disalin!");
                                }}
                            >
                                Salin
                            </Button>
                        </div>
                        <div className="flex items-end gap-2">
                            <Field
                                label="Xendit Callback URL"
                                className="flex-1"
                            >
                                <Input
                                    type="text"
                                    readOnly
                                    value={webhookUrls.xendit || ""}
                                />
                            </Field>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    navigator.clipboard.writeText(
                                        webhookUrls.xendit || ""
                                    );
                                    toast.success("URL disalin!");
                                }}
                            >
                                Salin
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Submit */}
                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={processing || !canUpdatePaymentSettings}
                        loading={processing}
                    >
                        <IconDeviceFloppy size={18} />
                        {processing ? t("common.buttons.saving") : "Simpan Konfigurasi"}
                    </Button>
                </div>
            </form>
        </>
    );
}

Payment.layout = (page) => <DashboardLayout children={page} />;