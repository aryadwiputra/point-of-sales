import { Head, Link, useForm } from "@inertiajs/react";
import Button from "@/Themes/Modern/Components/UI/Button";
import Checkbox from "@/Themes/Modern/Components/UI/Checkbox";
import Card from "@/Themes/Modern/Components/UI/Card";
import { Field, Input } from "@/Themes/Modern/Components/UI/Field";
import DateTimeInput from "@/Themes/Modern/Components/UI/DateTimeInput";
import Select from "@/Themes/Modern/Components/UI/Select";
import Textarea from "@/Themes/Modern/Components/UI/Textarea";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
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
                    isEdit ? t("vouchers.editTitle") : t("vouchers.createTitle")
                }
            />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("customer-vouchers.index")}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent)]"
                    >
                        <IconArrowLeft size={18} />{t("vouchers.back")}
                    </Link>
                    <PageHeader
                        title={
                            isEdit
                                ? t("vouchers.editTitle")
                                : t("vouchers.createTitle")
                        }
                        description={t("vouchers.formDescription")}
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <Card bodyClassName="p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--m-accent)]/10 text-[var(--m-accent)]">
                                <IconCreditCard size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t("vouchers.infoTitle")}</h2>
                                <p className="text-sm text-[var(--m-muted)]">{t("vouchers.infoDescription")}</p>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field
                                label={t("customers.title")}
                                error={errors.customer_id}
                                className="md:col-span-2"
                            >
                                <Select
                                    value={data.customer_id}
                                    onChange={(event) =>
                                        setData("customer_id", event.target.value)
                                    }
                                >
                                    <option value="">{t("common.placeholders.selectCustomer")}</option>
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

                            <Field label={t("vouchers.voucherCode")} error={errors.code}>
                                <Input
                                    type="text"
                                    value={data.code}
                                    onChange={(event) =>
                                        setData(
                                            "code",
                                            event.target.value.toUpperCase()
                                        )
                                    }
                                    placeholder={t("vouchers.codeHint")}
                                />
                            </Field>

                            <Field label={t("vouchers.voucherName")} error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) =>
                                        setData("name", event.target.value)
                                    }
                                    placeholder={t("vouchers.namePlaceholder")}
                                />
                            </Field>
                        </div>
                    </Card>
                    <Card title={t("vouchers.benefitPeriod")} bodyClassName="p-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label={t("vouchers.discountType")} error={errors.discount_type}>
                                <Select
                                    value={data.discount_type}
                                    onChange={(event) =>
                                        setData("discount_type", event.target.value)
                                    }
                                >
                                    <option value="fixed_amount">{t("common.labels.fixedAmount")}</option>
                                    <option value="percentage">{t("common.labels.percentage")}</option>
                                </Select>
                            </Field>

                            <Field label={t("vouchers.discountValue")} error={errors.discount_value}>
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

                            <Field label={t("common.labels.minPurchase")} error={errors.minimum_order}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={data.minimum_order}
                                    onChange={(event) =>
                                        setData("minimum_order", event.target.value)
                                    }
                                />
                            </Field>

                            <Field label={t("vouchers.activeToggle")}>
                                <Checkbox
                                    checked={data.is_active}
                                    onChange={(event) =>
                                        setData("is_active", event.target.checked)
                                    }
                                />
                            </Field>

                            <Field label={t("common.labels.validFrom")} error={errors.starts_at}>
                                <DateTimeInput
                                    value={data.starts_at}
                                    onChange={(event) =>
                                        setData("starts_at", event.target.value)
                                    }
                                />
                            </Field>

                            <Field label={t("common.labels.validUntil")} error={errors.expires_at}>
                                <DateTimeInput
                                    value={data.expires_at}
                                    onChange={(event) =>
                                        setData("expires_at", event.target.value)
                                    }
                                />
                            </Field>

                            <Field
                                label={t("common.labels.note")}
                                error={errors.notes}
                                className="md:col-span-2"
                            >
                                <Textarea
                                    rows={4}
                                    value={data.notes}
                                    onChange={(event) =>
                                        setData("notes", event.target.value)
                                    }
                                />
                            </Field>
                        </div>
                    </Card>

                    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <Link
                            href={route("customer-vouchers.index")}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--m-border-strong)] bg-[var(--m-surface-solid)] px-4 text-sm text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]"
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <Button type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("common.buttons.save")}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
