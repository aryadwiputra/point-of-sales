import { Head, Link, useForm } from "@inertiajs/react";
import FormButton, { buttonStyles } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateTimeInput from "@/Components/UI/DateTimeInput";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconArrowLeft,
    IconCreditCard,
    IconDeviceFloppy,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Form({ mode = "create", voucher = null, customers = [] }) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
    const { data, setData, post, put, processing, errors } = useForm({
        customer_id: voucher?.customer_id ? String(voucher.customer_id) : "",
        code: voucher?.code ?? "",
        name: voucher?.name ?? "",
        discount_type: voucher?.discount_type ?? "fixed_amount",
        discount_value: voucher?.discount_value
            ? String(voucher.discount_value)
            : "",
        minimum_order: voucher?.minimum_order
            ? String(voucher.minimum_order)
            : "0",
        is_active: Boolean(voucher?.is_active ?? true),
        starts_at: voucher?.starts_at
            ? new Date(voucher.starts_at).toISOString().slice(0, 16)
            : "",
        expires_at: voucher?.expires_at
            ? new Date(voucher.expires_at).toISOString().slice(0, 16)
            : "",
        notes: voucher?.notes ?? "",
    });

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route("customer-vouchers.update", voucher.id));
            return;
        }

        post(route("customer-vouchers.store"));
    };

    return (
        <>
            <Head
                title={
                    isEdit ? "Edit Voucher Customer" : "Buat Voucher Customer"
                }
            />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("customer-vouchers.index")}
                        className={buttonStyles({
                            variant: "ghost",
                            className: "mb-3 px-0",
                        })}
                    >
                        <IconArrowLeft size={18} />
                        Kembali ke voucher customer
                    </Link>
                    <PageHeader
                        title={
                            isEdit
                                ? "Edit Voucher Customer"
                                : "Buat Voucher Customer"
                        }
                        description="Distribusikan voucher promosi untuk pelanggan tertentu."
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconCreditCard size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    Informasi Voucher
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Tentukan pelanggan, kode, dan identitas voucher personal.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field
                                label="Pelanggan"
                                error={errors.customer_id}
                                className="md:col-span-2"
                            >
                                <Select
                                    value={data.customer_id}
                                    onChange={(event) =>
                                        setData("customer_id", event.target.value)
                                    }
                                >
                                    <option value="">Pilih pelanggan</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name} | {customer.no_telp || "-"} |{" "}
                                            {customer.is_loyalty_member
                                                ? `${customer.loyalty_tier} / ${customer.loyalty_points} poin`
                                                : "non-member"}
                                        </option>
                                    ))}
                                </Select>
                            </Field>

                            <Field label="Kode Voucher" error={errors.code}>
                                <Input
                                    type="text"
                                    value={data.code}
                                    onChange={(event) =>
                                        setData(
                                            "code",
                                            event.target.value.toUpperCase()
                                        )
                                    }
                                    placeholder="Kosongkan untuk generate otomatis"
                                />
                            </Field>

                            <Field label="Nama Voucher" error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) =>
                                        setData("name", event.target.value)
                                    }
                                    placeholder="Contoh: Voucher Member Mei"
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                            Benefit & Periode
                        </h2>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Tipe Diskon" error={errors.discount_type}>
                                <Select
                                    value={data.discount_type}
                                    onChange={(event) =>
                                        setData("discount_type", event.target.value)
                                    }
                                >
                                    <option value="fixed_amount">Potongan Nominal</option>
                                    <option value="percentage">Persentase (%)</option>
                                </Select>
                            </Field>

                            <Field label="Nilai Diskon" error={errors.discount_value}>
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={data.discount_value}
                                    onChange={(event) =>
                                        setData("discount_value", event.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Minimum Belanja" error={errors.minimum_order}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={data.minimum_order}
                                    onChange={(event) =>
                                        setData("minimum_order", event.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Voucher aktif">
                                <Checkbox
                                    checked={data.is_active}
                                    onChange={(event) =>
                                        setData("is_active", event.target.checked)
                                    }
                                />
                            </Field>

                            <Field label="Mulai Berlaku" error={errors.starts_at}>
                                <DateTimeInput
                                    
                                    value={data.starts_at}
                                    onChange={(event) =>
                                        setData("starts_at", event.target.value)
                                    }
                                />
                            </Field>

                            <Field label="Berakhir Pada" error={errors.expires_at}>
                                <DateTimeInput
                                    
                                    value={data.expires_at}
                                    onChange={(event) =>
                                        setData("expires_at", event.target.value)
                                    }
                                />
                            </Field>

                            <Field
                                label="Catatan"
                                error={errors.notes}
                                className="md:col-span-2"
                            >
                                <Textarea
                                    rows="4"
                                    value={data.notes}
                                    onChange={(event) =>
                                        setData("notes", event.target.value)
                                    }
                                />
                            </Field>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <Link
                            href={route("customer-vouchers.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <FormButton type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("common.buttons.save")}
                        </FormButton>
                    </div>
                </form>
            </div>
        </>
    );
}
