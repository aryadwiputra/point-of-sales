import { useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { post as httpPost } from "@/Services/http";
import FormButton, { buttonStyles } from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import DateTimeInput from "@/Components/UI/DateTimeInput";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import BasicSection from "@/Components/PricingRules/BasicSection";
import QtyBreakSection from "@/Components/PricingRules/QtyBreakSection";
import BundleSection from "@/Components/PricingRules/BundleSection";
import BuyGetSection from "@/Components/PricingRules/BuyGetSection";
import PreviewSection from "@/Components/PricingRules/PreviewSection";
import { IconArrowLeft, IconDeviceFloppy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Form({
    mode = "create",
    rule = null,
    products = [],
    categories = [],
    tierOptions = [],
    kindOptions = [],
}) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
    const { data, setData, post, put, processing, errors } = useForm({
        name: rule?.name ?? "",
        kind: rule?.kind ?? "standard_discount",
        is_active: Boolean(rule?.is_active ?? true),
        priority: String(rule?.priority ?? 100),
        target_type: rule?.target_type ?? "all",
        product_id: rule?.product_id ? String(rule.product_id) : "",
        category_id: rule?.category_id ? String(rule.category_id) : "",
        customer_scope: rule?.customer_scope ?? "all",
        eligible_loyalty_tiers: rule?.eligible_loyalty_tiers ?? [],
        discount_type: rule?.discount_type ?? "percentage",
        discount_value:
            rule?.discount_value !== undefined && rule?.discount_value !== null
                ? String(rule.discount_value)
                : "",
        preview_quantity_multiplier: String(rule?.preview_quantity_multiplier ?? 1),
        starts_at: rule?.starts_at
            ? new Date(rule.starts_at).toISOString().slice(0, 16)
            : "",
        ends_at: rule?.ends_at
            ? new Date(rule.ends_at).toISOString().slice(0, 16)
            : "",
        notes: rule?.notes ?? "",
        qty_breaks: rule?.qty_breaks?.length
            ? rule.qty_breaks.map((item) => ({
                  min_qty: String(item.min_qty),
                  discount_type: item.discount_type,
                  discount_value: String(item.discount_value),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [{ min_qty: "3", discount_type: "fixed_price", discount_value: "", sort_order: "0" }],
        bundle_items: rule?.bundle_items?.length
            ? rule.bundle_items.map((item) => ({
                  product_id: String(item.product_id),
                  quantity: String(item.quantity),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [
                  { product_id: "", quantity: "1", sort_order: "0" },
                  { product_id: "", quantity: "1", sort_order: "1" },
              ],
        buy_get_items: rule?.buy_get_items?.length
            ? rule.buy_get_items.map((item) => ({
                  product_id: String(item.product_id),
                  role: item.role,
                  quantity: String(item.quantity),
                  sort_order: String(item.sort_order ?? 0),
              }))
            : [
                  { product_id: "", role: "buy", quantity: "1", sort_order: "0" },
                  { product_id: "", role: "get", quantity: "1", sort_order: "1" },
              ],
    });
    const [previewState, setPreviewState] = useState({
        loading: false,
        data: null,
    });

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route("pricing-rules.update", rule.id));
            return;
        }

        post(route("pricing-rules.store"));
    };

    const updateArrayRow = (key, index, field, value) => {
        const next = [...data[key]];
        next[index] = { ...next[index], [field]: value };
        setData(key, next);
    };

    const addRow = (key, template) => {
        setData(key, [...data[key], template]);
    };

    const removeRow = (key, index) => {
        setData(
            key,
            data[key].filter((_, currentIndex) => currentIndex !== index)
        );
    };

    const runPreview = async () => {
        setPreviewState({ loading: true, data: null });

        try {
            const response = await httpPost(route("pricing-rules.preview"), data);
            setPreviewState({ loading: false, data: response.data?.data ?? null });
        } catch {
            setPreviewState({ loading: false, data: null });
        }
    };

    const previewGroups = previewState.data?.applied_groups || [];

    return (
        <>
            <Head title={isEdit ? t("pricingRules.editTitle") : t("pricingRules.createTitle")} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("pricing-rules.index")}
                        className={buttonStyles({
                            variant: "ghost",
                            className: "mb-3 px-0",
                        })}
                    >
                        <IconArrowLeft size={18} />{t("pricingRules.backToPromos")}</Link>
                    <PageHeader
                        title={isEdit ? t("pricingRules.editTitle") : t("pricingRules.createTitle")}
                        description={t("pricingRules.formSubtitle")}
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <BasicSection
                        data={data}
                        setData={setData}
                        errors={errors}
                        products={products}
                        categories={categories}
                        tierOptions={tierOptions}
                        kindOptions={kindOptions}
                    />

                    <QtyBreakSection
                        data={data}
                        setData={setData}
                        errors={errors}
                        updateArrayRow={updateArrayRow}
                        addRow={addRow}
                        removeRow={removeRow}
                    />

                    <BundleSection
                        data={data}
                        setData={setData}
                        updateArrayRow={updateArrayRow}
                        addRow={addRow}
                        removeRow={removeRow}
                        products={products}
                    />

                    <BuyGetSection
                        data={data}
                        updateArrayRow={updateArrayRow}
                        addRow={addRow}
                        removeRow={removeRow}
                        products={products}
                    />

                    <Card
                        title={t("pricingRules.scheduleTitle")}
                        description={t("pricingRules.scheduleHint")}
                    >
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label={t("pricingRules.start")}>
                                <DateTimeInput
                                    value={data.starts_at}
                                    onChange={(event) =>
                                        setData("starts_at", event.target.value)
                                    }
                                />
                            </Field>
                            <Field label={t("pricingRules.end")}>
                                <DateTimeInput
                                    value={data.ends_at}
                                    onChange={(event) =>
                                        setData("ends_at", event.target.value)
                                    }
                                />
                            </Field>
                            <Field label={t("common.labels.note")} className="md:col-span-2">
                                <Textarea
                                    rows={3}
                                    value={data.notes}
                                    onChange={(event) =>
                                        setData("notes", event.target.value)
                                    }
                                />
                            </Field>
                            <Field label={t("pricingRules.activateRule")}>
                                <Checkbox
                                    checked={data.is_active}
                                    onChange={(event) =>
                                        setData("is_active", event.target.checked)
                                    }
                                />
                            </Field>
                        </div>
                    </Card>

                    <PreviewSection
                        previewState={previewState}
                        previewGroups={previewGroups}
                        onPreview={runPreview}
                    />

                    <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        <Link
                            href={route("pricing-rules.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <FormButton type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("pricingRules.saveRule")}
                        </FormButton>
                    </div>
                </form>
            </div>
        </>
    );
}