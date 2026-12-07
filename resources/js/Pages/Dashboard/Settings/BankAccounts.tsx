import { useEffect, useState } from "react";
import { Head, usePage, router, Link } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconBuildingBank,
    IconPlus,
    IconPencil,
    IconTrash,
    IconGripVertical,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import PageHeader from "@/Components/UI/PageHeader";
import Switch from "@/Components/UI/Switch";
import { useTranslation } from "react-i18next";

export default function BankAccounts({ bankAccounts = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const canUpdatePaymentSettings = can("payment-settings-update");

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const handleDelete = () => {
        router.delete(route("settings.bank-accounts.destroy", confirming.id));
        setConfirming(null);
    };

    const handleToggle = (bank) => {
        router.patch(route("settings.bank-accounts.toggle", bank.id));
    };

    return (
        <>
            <Head title={t("settings.bankAccounts.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("settings.bankAccounts.title")}
                description={t("settings.bankAccounts.description")}
            />

            <div className="max-w-3xl space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {t("settings.bankAccounts.listTitleCount", { count: bankAccounts.length })}
                        </h3>
                        {canUpdatePaymentSettings && (
                            <Link
                                href={route("settings.bank-accounts.create")}
                                className={buttonStyles({ size: "sm" })}
                            >
                                <IconPlus size={18} />{t("settings.bankAccounts.addBank")}</Link>
                        )}
                    </div>

                    {bankAccounts.length > 0 ? (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {bankAccounts.map((bank) => (
                                <div
                                    key={bank.id}
                                    className={`p-4 flex items-center gap-4 ${
                                        !bank.is_active ? "opacity-50" : ""
                                    }`}
                                >
                                    <div className="text-slate-400 cursor-move">
                                        <IconGripVertical size={20} />
                                    </div>
                                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                        {bank.logo_url ? (
                                            <img
                                                src={bank.logo_url}
                                                alt={bank.bank_name}
                                                className="max-w-full max-h-full object-contain"
                                            />
                                        ) : (
                                            <IconBuildingBank
                                                size={24}
                                                className="text-slate-500"
                                            />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {bank.bank_name}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {bank.account_number} • {bank.account_name}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {canUpdatePaymentSettings && (
                                            <>
                                                <Switch
                                                    checked={bank.is_active}
                                                    onChange={() => handleToggle(bank)}
                                                    label={bank.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                                />
                                                <Link
                                                    href={route("settings.bank-accounts.edit", bank.id)}
                                                    aria-label={`Edit ${bank.bank_name}`}
                                                    className={buttonStyles({ variant: "ghost", size: "sm", iconOnly: true })}
                                                >
                                                    <IconPencil size={18} />
                                                </Link>
                                                <IconButton
                                                    label={t("common.a11y.deleteName", { name: bank.bank_name })}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setConfirming(bank)}
                                                    className="text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                                                >
                                                    <IconTrash size={18} />
                                                </IconButton>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <IconBuildingBank
                                size={48}
                                className="mx-auto text-slate-300 dark:text-slate-600 mb-3"
                            />
                            <p className="text-slate-500 dark:text-slate-400">{t("settings.bankAccounts.empty")}</p>
                        </div>
                    )}
                </div>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t("settings.bankAccounts.deleteTitle")}
                    description={t("settings.bankAccounts.deleteDescription", { name: confirming?.bank_name })}
                />
            </div>
        </>
    );
}

BankAccounts.layout = (page) => <DashboardLayout children={page} />;