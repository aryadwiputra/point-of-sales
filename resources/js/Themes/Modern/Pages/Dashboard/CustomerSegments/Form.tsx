import { Head, Link, useForm } from "@inertiajs/react";
import Button from "@/Themes/Modern/Components/UI/Button";
import Checkbox from "@/Themes/Modern/Components/UI/Checkbox";
import Card from "@/Themes/Modern/Components/UI/Card";
import { Field, Input } from "@/Themes/Modern/Components/UI/Field";
import Select from "@/Themes/Modern/Components/UI/Select";
import Textarea from "@/Themes/Modern/Components/UI/Textarea";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import { IconArrowLeft, IconDeviceFloppy, IconUsersGroup } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
export default function Form({ mode = "create", segment = null }) {
    const { t } = useTranslation();
    const isEdit = mode === "edit";
    const { data, setData, post, put, processing, errors } = useForm({
        name: segment?.name ?? "",
        type: segment?.type ?? "manual",
        is_active: Boolean(segment?.is_active ?? true),
        description: segment?.description ?? "",
        auto_rule_type: segment?.auto_rule_type ?? "spending",
        rule_config: {
            min_total_spent: String(segment?.rule_config?.min_total_spent ?? 1500000),
            min_transaction_count: String(segment?.rule_config?.min_transaction_count ?? 5),
            recent_days: String(segment?.rule_config?.recent_days ?? 45),
            inactivity_days_min: String(segment?.rule_config?.inactivity_days_min ?? 30),
            require_outstanding_receivable: Boolean(segment?.rule_config?.require_outstanding_receivable ?? true),
            overdue_only: Boolean(segment?.rule_config?.overdue_only ?? false),
        },
    });

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route("customer-segments.update", segment.id));
            return;
        }

        post(route("customer-segments.store"));
    };

    const setRuleConfig = (key, value) => {
        setData("rule_config", {
            ...data.rule_config,
            [key]: value,
        });
    };
    return (
        <>
            <Head title={isEdit ? "Edit Segment Customer" : "Buat Segment Customer"} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route("customer-segments.index")}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent)]"
                    >
                        <IconArrowLeft size={18} />{t("segments.back")}
                    </Link>
                    <PageHeader
                        title={isEdit ? "Edit Segment Customer" : "Buat Segment Customer"}
                        description={t("segments.formDescription")}
                    />
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <Card bodyClassName="p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--m-accent)]/10 text-[var(--m-accent)]">
                                <IconUsersGroup size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t("segments.infoTitle")}</h2>
                                <p className="text-sm text-[var(--m-muted)]">{t("segments.typeHint")}</p>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label={t("segments.segmentName")} error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData("name", event.target.value)}
                                />
                            </Field>
                            <Field label={t("segments.segmentType")}>
                                <Select
                                    value={data.type}
                                    onChange={(event) => setData("type", event.target.value)}
                                >
                                    <option value="manual">{t("segments.manualTag")}</option>
                                    <option value="auto">{t("segments.autoSegment")}</option>
                                </Select>
                            </Field>
                            <Field label={t("common.labels.description")} className="md:col-span-2">
                                <Textarea
                                    rows={3}
                                    value={data.description}
                                    onChange={(event) => setData("description", event.target.value)}
                                />
                            </Field>
                            <Field label={t("segments.activeToggle")}>
                                <Checkbox
                                    checked={data.is_active}
                                    onChange={(event) => setData("is_active", event.target.checked)}
                                />
                            </Field>
                        </div>
                    </Card>
                    {data.type === "auto" && (
                        <Card title={t("segments.ruleTitle")} bodyClassName="p-5">
                            <div className="grid gap-4 md:grid-cols-2">
                                <Field label={t("segments.ruleType")}>
                                    <Select
                                        value={data.auto_rule_type}
                                        onChange={(event) => setData("auto_rule_type", event.target.value)}
                                    >
                                        <option value="spending">{t("segments.rule.spending")}</option>
                                        <option value="purchase_frequency">{t("segments.rule.frequency")}</option>
                                        <option value="receivable_behavior">{t("segments.rule.receivable")}</option>
                                    </Select>
                                </Field>

                                {data.auto_rule_type === "spending" && (
                                    <Field label={t("segments.minSpending")}>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={data.rule_config.min_total_spent}
                                            onChange={(event) => setRuleConfig("min_total_spent", event.target.value)}
                                        />
                                    </Field>
                                )}

                                {data.auto_rule_type === "purchase_frequency" && (
                                    <>
                                        <Field label={t("segments.minTransactions")}>
                                            <Input
                                                type="number"
                                                min="0"
                                                value={data.rule_config.min_transaction_count}
                                                onChange={(event) => setRuleConfig("min_transaction_count", event.target.value)}
                                            />
                                        </Field>
                                        <Field label={t("segments.days")}>
                                            <Input
                                                type="number"
                                                min="1"
                                                value={
                                                    data.name.toLowerCase().includes("inactive")
                                                        ? data.rule_config.inactivity_days_min
                                                        : data.rule_config.recent_days
                                                }
                                                onChange={(event) =>
                                                    setRuleConfig(
                                                        data.name.toLowerCase().includes("inactive")
                                                            ? "inactivity_days_min"
                                                            : "recent_days",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </Field>
                                    </>
                                )}

                                {data.auto_rule_type === "receivable_behavior" && (
                                    <div className="md:col-span-2 space-y-3">
                                        <Field label={t("segments.hasReceivable")}>
                                            <Checkbox
                                                checked={data.rule_config.require_outstanding_receivable}
                                                onChange={(event) => setRuleConfig("require_outstanding_receivable", event.target.checked)}
                                            />
                                        </Field>
                                        <Field label={t("segments.overdueOnly")}>
                                            <Checkbox
                                                checked={data.rule_config.overdue_only}
                                                onChange={(event) => setRuleConfig("overdue_only", event.target.checked)}
                                            />
                                        </Field>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}

                    <div className="flex flex-col gap-3 border-t border-[var(--m-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <Link
                            href={route("customer-segments.index")}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--m-border-strong)] bg-[var(--m-surface-solid)] px-4 text-sm text-[var(--m-text)] hover:bg-[var(--m-surface-muted)]"
                        >
                            {t("common.buttons.cancel")}
                        </Link>
                        <Button type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing
                                ? t("common.buttons.saving")
                                : t("customers.saveSegment")}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
