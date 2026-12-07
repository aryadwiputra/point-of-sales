import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Head, useForm, Link, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { IconArrowLeft, IconCheck } from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Switch from "@/Components/UI/Switch";
import { useAuthorization } from "@/Utils/authorization";

export default function BankAccountForm({ bankAccount = null }) {
    const { t } = useTranslation();
    const isEdit = !!bankAccount;
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const canUpdatePaymentSettings = can("payment-settings-update");
    const { data, setData, post, processing, errors } = useForm({
        _method: isEdit ? "PUT" : "POST",
        bank_name: bankAccount?.bank_name || "",
        account_number: bankAccount?.account_number || "",
        account_name: bankAccount?.account_name || "",
        logo: null,
        is_active: bankAccount?.is_active ?? true,
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (isEdit) {
            post(route("settings.bank-accounts.update", bankAccount.id), {
                forceFormData: true,
            });
        } else {
            post(route("settings.bank-accounts.store"), {
                forceFormData: true,
            });
        }
    };

    return (
        <>
            <Head title={isEdit ? t("settings.bankAccounts.editTitle") : t("settings.bankAccounts.createTitle")} />
            <div className="max-w-3xl space-y-6">
                <PageHeader
                    title={isEdit ? t("settings.bankAccounts.editTitle") : t("settings.bankAccounts.createTitle")}
                    description={t("settings.bankAccounts.formDescription")}
                    actions={
                        <Link
                            href={route("settings.bank-accounts.index")}
                            className={buttonStyles({ variant: "secondary", size: "sm" })}
                        >
                            <IconArrowLeft size={18} />
                            {t("common.buttons.back")}
                        </Link>
                    }
                />

                <form
                    onSubmit={handleSubmit}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4"
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label={t("settings.bankAccounts.bankName")} error={errors.bank_name}>
                            <Input
                                placeholder={t("settings.bankAccounts.bankNamePlaceholder")}
                                value={data.bank_name}
                                onChange={(e) => setData("bank_name", e.target.value)}
                                disabled={!canUpdatePaymentSettings}
                            />
                        </Field>
                        <Field label={t("settings.bankAccounts.accountNumber")} error={errors.account_number}>
                            <Input
                                placeholder="1234567890"
                                value={data.account_number}
                                onChange={(e) => setData("account_number", e.target.value)}
                                disabled={!canUpdatePaymentSettings}
                            />
                        </Field>
                    </div>
                    <Field label={t("settings.bankAccounts.holderName")} error={errors.account_name}>
                        <Input
                            placeholder={t("settings.bankAccounts.holderPlaceholder")}
                            value={data.account_name}
                            onChange={(e) => setData("account_name", e.target.value)}
                            disabled={!canUpdatePaymentSettings}
                        />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label={t("settings.bankAccounts.logoOptional")} error={errors.logo}>
                            <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                    setData("logo", e.target.files?.[0] || null)
                                }
                                disabled={!canUpdatePaymentSettings}
                                className="h-11"
                            />
                        </Field>
                        <div className="flex items-end pb-2">
                            <Switch
                                checked={data.is_active}
                                onChange={(e) => setData("is_active", e.target.checked)}
                                disabled={!canUpdatePaymentSettings}
                                label={t("common.labels.active")}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            type="submit"
                            disabled={processing || !canUpdatePaymentSettings}
                            loading={processing}
                        >
                            <IconCheck size={18} />
                            {isEdit ? "Update" : t("common.buttons.save")}
                        </Button>
                        <Link
                            href={route("settings.bank-accounts.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                    </div>
                </form>
            </div>
        </>
    );
}

BankAccountForm.layout = (page) => <DashboardLayout children={page} />;