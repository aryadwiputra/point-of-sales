import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import type { PricingRuleEntity, AuditLogEntity, Paginated } from "@/Types";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import Select from "@/Components/UI/Select";
import {
    IconChartInfographic,
    IconCirclePlus,
    IconPencil,
    IconTrash,
} from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

const RULE_STATUS_KEYS = {
    active: "pricingRules.statusActiveLower",
    scheduled: "pricingRules.statusScheduledLower",
    expired: "pricingRules.statusExpiredLower",
    inactive: "pricingRules.statusInactiveLower",
};

const discountLabel = (rule, t) => {
    if (rule.kind === "bundle_price") {
        return `Bundle ${formatCurrency(rule.discount_value)}`;
    }

    if (rule.kind === "buy_x_get_y") {
        return t("pricingRules.itemRuleCount", { count: rule.buy_get_items_count || 0 });
    }

    if (rule.discount_type === "percentage") {
        return `${Number(rule.discount_value)}%`;
    }

    if (rule.discount_type === "fixed_price") {
        return t("pricingRules.fixedPriceLabel", {
            amount: formatCurrency(rule.discount_value),
        });
    }

    return t("pricingRules.cutLabel", {
        amount: formatCurrency(rule.discount_value),
    });
};

const targetLabel = (rule, t) => {
    if (rule.target_type === "product") return rule.product?.title || t("pricingRules.product");
    if (rule.target_type === "category") {
        return rule.category?.name || t("pricingRules.category");
    }

    return t("pricingRules.allProducts");
};

const customerScopeLabel = (scope, t) => {
    if (scope === "walk_in") return t("common.labels.generalCustomer");
    if (scope === "registered") return t("customers.title");
    if (scope === "member") return t("common.labels.member");
    return t("common.labels.all");
};

const kindLabel = (kind, t) => {
    if (kind === "qty_break") return t("pricingRules.kindWholesale");
    if (kind === "bundle_price") return t("pricingRules.kindBundle");
    if (kind === "buy_x_get_y") return "BXGY";
    return t("pricingRules.kindStandard");
};

export default function Index({
    rules,
    filters,
    summary = {},
    recentAudits = [],
}: {
    rules: Paginated<PricingRuleEntity>;
    filters: Record<string, string>;
    summary?: { active?: number; scheduled?: number; expired?: number; inactive?: number };
    recentAudits?: AuditLogEntity[];
}) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const hasData = rules.data.length > 0;

    const handleFilterChange = (key, value) => {
        router.get(
            route("pricing-rules.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    const handleDelete = () => {
        router.delete(route("pricing-rules.destroy", confirming.id));
        toast.success(t("pricingRules.deleted"));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("pricingRules.pageTitle")} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("pricingRules.pageTitle")}
                    description={t("pricingRules.subtitle")}
                    actions={
                        can("pricing-rules-create") && (
                            <Link
                                href={route("pricing-rules.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("pricingRules.createRule")}</Link>
                        )
                    }
                />

                <div className="mb-4 grid gap-3 md:grid-cols-4">
                    {[
                        { label: t("pricingRules.statusActive"), value: summary.active || 0 },
                        { label: t("pricingRules.statusScheduled"), value: summary.scheduled || 0 },
                        { label: t("pricingRules.statusExpired"), value: summary.expired || 0 },
                        { label: t("pricingRules.statusInactive"), value: summary.inactive || 0 },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {item.label}
                            </p>
                            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                        <div className="md:col-span-2">
                            <SearchInput
                                value={filters.search || ""}
                                onChange={(event) =>
                                    handleFilterChange("search", event.target.value)
                                }
                                label={t("pricingRules.searchRule")}
                                placeholder={t("pricingRules.searchRulePlaceholder")}
                            />
                        </div>
                        <Field label={t("common.labels.status")}>
                            <Select
                                value={filters.status || ""}
                                onChange={(event) =>
                                    handleFilterChange("status", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allStatus")}</option>
                                <option value="active">{t("common.labels.active")}</option>
                                <option value="inactive">{t("common.labels.inactive")}</option>
                            </Select>
                        </Field>
                        <Field label={t("crmReminders.target")}>
                            <Select
                                value={filters.target_type || ""}
                                onChange={(event) =>
                                    handleFilterChange("target_type", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">{t("pricingRules.allTargets")}</option>
                                <option value="all">{t("pricingRules.allProducts")}</option>
                                <option value="product">{t("products.title")}</option>
                                <option value="category">{t("common.labels.category")}</option>
                            </Select>
                        </Field>
                        <Field label={t("pricingRules.kind")}>
                            <Select
                                value={filters.kind || ""}
                                onChange={(event) =>
                                    handleFilterChange("kind", event.target.value)
                                }
                                className="h-11"
                            >
                                <option value="">{t("pricingRules.allKinds")}</option>
                                <option value="standard_discount">{t("pricingRules.kindStandard")}</option>
                                <option value="qty_break">{t("pricingRules.kindWholesale")}</option>
                                <option value="bundle_price">{t("pricingRules.kindBundle")}</option>
                                <option value="buy_x_get_y">{t("pricingRules.kindBxgy")}</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title={t("pricingRules.listTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("pricingRules.rule")}</Table.Th>
                                <Table.Th>{t("crmReminders.target")}</Table.Th>
                                <Table.Th>{t("pricingRules.scope")}</Table.Th>
                                <Table.Th>{t("pricingRules.kind")}</Table.Th>
                                <Table.Th>{t("common.labels.discount")}</Table.Th>
                                <Table.Th>{t("pricingRules.priority")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th className="w-28 text-center">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {hasData ? (
                                rules.data.map((rule) => (
                                    <Table.Tr
                                        key={rule.id}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <Table.Td>
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                                    <IconChartInfographic size={18} />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                        {rule.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {rule.starts_at
                                                            ? formatDateTime(rule.starts_at, {
                                                                dateStyle: "medium",
                                                                timeStyle: "short",
                                                            })
                                                            : t("pricingRules.noStartSchedule")}
                                                    </p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>{targetLabel(rule, t)}</Table.Td>
                                        <Table.Td>
                                            {customerScopeLabel(rule.customer_scope, t)}
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                {kindLabel(rule.kind, t)}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>{discountLabel(rule, t)}</Table.Td>
                                        <Table.Td>{rule.priority}</Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    rule.status_label === "active"
                                                        ? "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400"
                                                        : rule.status_label === "scheduled"
                                                          ? "bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-300"
                                                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                }`}
                                            >
                                                {t(
                                                    RULE_STATUS_KEYS[
                                                        rule.status_label
                                                    ] ??
                                                        "pricingRules.statusInactiveLower"
                                                )}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("pricing-rules-update") && (
                                                    <Link
                                                        href={route("pricing-rules.edit", rule.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-warning-200 bg-warning-50 text-warning-600 hover:bg-warning-100 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300"
                                                    >
                                                        <IconPencil size={16} />
                                                    </Link>
                                                )}
                                                {can("pricing-rules-delete") && (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: rule.name })}
                                                        variant="secondary"
                                                        onClick={() => setConfirming(rule)}
                                                        className="border-danger-200 bg-danger-50 text-danger-600 hover:bg-danger-100 dark:border-danger-800 dark:bg-danger-950/30 dark:text-danger-300"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty
                                    colSpan={8}
                                    message={t("pricingRules.empty")}
                                >
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconChartInfographic
                                            size={28}
                                            className="text-slate-400"
                                        />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {rules.last_page > 1 && <Pagination links={rules.links} />}

                {recentAudits.length > 0 && (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t("pricingRules.recentActivity")}</h2>
                        <div className="mt-4 space-y-3">
                            {recentAudits.map((audit) => (
                                <div
                                    key={audit.id}
                                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
                                >
                                    <div>
                                        <p className="font-medium text-slate-800 dark:text-slate-200">
                                            {audit.description}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {audit.event}
                                        </p>
                                    </div>
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {formatDateTime(audit.created_at, {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("pricingRules.deleteTitle")}
                description={t("pricingRules.deleteDescription", { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
