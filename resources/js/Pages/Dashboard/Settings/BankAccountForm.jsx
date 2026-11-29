import { useEffect } from "react";
import { Head, useForm, Link, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconArrowLeft,
    IconCheck,
    IconBuildingBank,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Switch from "@/Components/UI/Switch";
import { useAuthorization } from "@/Utils/authorization";

export default function BankAccountForm({ bankAccount = null }) {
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
            <Head title={isEdit ? "Edit Rekening Bank" : "Tambah Rekening Bank"} />
            <div className="max-w-3xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{isEdit ? "Edit Rekening Bank" : "Tambah Rekening Bank"}</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Masukkan detail rekening bank untuk pembayaran transfer.
                        </p>
                    </div>
                    <Link
                        href={route("settings.bank-accounts.index")}
                        className={buttonStyles({ variant: "secondary", size: "sm" })}
                    >
                        <IconArrowLeft size={18} />
                        Kembali
                    </Link>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4"
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="Nama Bank" error={errors.bank_name}>
                            <Input
                                placeholder="BCA, Mandiri, BNI..."
                                value={data.bank_name}
                                onChange={(e) => setData("bank_name", e.target.value)}
                                disabled={!canUpdatePaymentSettings}
                            />
                        </Field>
                        <Field label="Nomor Rekening" error={errors.account_number}>
                            <Input
                                placeholder="1234567890"
                                value={data.account_number}
                                onChange={(e) => setData("account_number", e.target.value)}
                                disabled={!canUpdatePaymentSettings}
                            />
                        </Field>
                    </div>
                    <Field label="Atas Nama" error={errors.account_name}>
                        <Input
                            placeholder="Nama pemilik rekening"
                            value={data.account_name}
                            onChange={(e) => setData("account_name", e.target.value)}
                            disabled={!canUpdatePaymentSettings}
                        />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="Logo Bank (opsional)" error={errors.logo}>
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
                                label="Aktif"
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
                            {isEdit ? "Update" : "Simpan"}
                        </Button>
                        <Link
                            href={route("settings.bank-accounts.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            Batal
                        </Link>
                    </div>
                </form>
            </div>
        </>
    );
}

BankAccountForm.layout = (page) => <DashboardLayout children={page} />;