
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import Badge from "@/Components/UI/Badge";
import { statusMeta, stockOpnameStatus } from "@/Utils/status";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import {
    IconCirclePlus,
    IconClipboardCheck,
    IconEye,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({ stockOpnames, filters, warehouses = [] }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreateStockOpnames = can("stock-opnames-create");

    const handleFilterChange = (key, value) => {
        router.get(
            route("stock-opnames.index"),
            {
                ...filters,
                [key]: value,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    return (
        <>
            <Head title={t("stockOpnames.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("stockOpnames.pageTitle")}
                description={t("stockOpnames.subtitle")}
                actions={
                    canCreateStockOpnames && (
                        <Link
                            href={route("stock-opnames.create")}
                            className={buttonStyles()}
                        >
                            <IconCirclePlus size={18} strokeWidth={1.5} />{t("stockOpnames.createSession")}</Link>
                    )
                }
            />

            <div className="mb-4 grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-5">
                <SearchInput
                    value={filters.search || ""}
                    onChange={(event) =>
                        handleFilterChange("search", event.target.value)
                    }
                    label={t("stockOpnames.searchCode")}
                    placeholder={t("stockOpnames.searchCodePlaceholder")}
                    inputClassName="h-11"
                />

                <Field label={t("common.labels.status")}>
                    <Select
                        value={filters.status || ""}
                        onChange={(event) =>
                            handleFilterChange("status", event.target.value)
                        }
                        className="h-11"
                    >
                        <option value="">{t("common.labels.allStatus")}</option>
                        <option value="draft">{t("purchaseOrders.status.draft")}</option>
                        <option value="finalized">{t("stockOpnames.statusFinalized")}</option>
                    </Select>
                </Field>

                <Field label={t("stockOpnames.warehouse")}>
                    <Select
                        value={filters.warehouse_id || ""}
                        onChange={(event) => handleFilterChange("warehouse_id", event.target.value)}
                        className="h-11"
                    >
                        <option value="">{t("stockOpnames.allWarehouses")}</option>
                        {warehouses.map((w) => (
                            <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("stockOpnames.fromDate")}>
                    <DateInput
                        
                        value={filters.date_from || ""}
                        onChange={(event) =>
                            handleFilterChange("date_from", event.target.value)
                        }
                        className="h-11"
                    />
                </Field>
                <Field label={t("stockOpnames.toDate")}>
                    <DateInput
                        
                        value={filters.date_to || ""}
                        onChange={(event) =>
                            handleFilterChange("date_to", event.target.value)
                        }
                        className="h-11"
                    />
                </Field>
            </div>

            <Table.Card title={t("stockOpnames.listTitle")} className="hidden sm:block">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("stockOpnames.code")}</Table.Th>
                            <Table.Th>{t("common.labels.status")}</Table.Th>
                            <Table.Th>{t("stockOpnames.itemCount")}</Table.Th>
                            <Table.Th>{t("stockOpnames.createdBy")}</Table.Th>
                            <Table.Th>{t("stockOpnames.finalizedAt")}</Table.Th>
                            <Table.Th className="w-24 text-center">{t("common.labels.action")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stockOpnames.data.length > 0 ? (
                            stockOpnames.data.map((stockOpname) => (
                                <Table.Tr
                                    key={stockOpname.id}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <Table.Td>
                                        <div>
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                {stockOpname.code}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {stockOpname.notes || t("stockOpnames.withoutNotes")}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <Badge tone={statusMeta(stockOpnameStatus, stockOpname.status, t).tone}>
                                            {statusMeta(stockOpnameStatus, stockOpname.status, t).label}
                                        </Badge>
                                    </Table.Td>
                                    <Table.Td>{stockOpname.items_count}</Table.Td>
                                    <Table.Td>{stockOpname.creator?.name || "-"}</Table.Td>
                                    <Table.Td>
                                        {stockOpname.finalized_at
                                            ? `${stockOpname.finalizer?.name || "-"} • ${formatDateTime(stockOpname.finalized_at, { dateStyle: "medium", timeStyle: "short" })}`
                                            : "-"}
                                    </Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route("stock-opnames.show", stockOpname.id)}
                                            aria-label={t("common.a11y.viewName", { name: stockOpname.code })}
                                            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                        >
                                            <IconEye size={18} />
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={6}
                                message={
                                    <div className="text-slate-500 dark:text-slate-400">{t("stockOpnames.empty")}</div>
                                }
                            >
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconClipboardCheck size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {stockOpnames.data.length ? (
                    stockOpnames.data.map((stockOpname) => {
                        const status = statusMeta(
                            stockOpnameStatus,
                            stockOpname.status,
                            t
                        );
                        return (
                            <Link
                                key={stockOpname.id}
                                href={route("stock-opnames.show", stockOpname.id)}
                                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                            {stockOpname.code}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {stockOpname.notes ||
                                                t("stockOpnames.withoutNotes")}
                                        </p>
                                    </div>
                                    <Badge tone={status.tone}>
                                        {status.label}
                                    </Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("stockOpnames.itemCount")}
                                        </p>
                                        <p className="font-medium">
                                            {stockOpname.items_count}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("stockOpnames.createdBy")}
                                        </p>
                                        <p className="font-medium">
                                            {stockOpname.creator?.name || "-"}
                                        </p>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {stockOpname.finalized_at
                                        ? `${stockOpname.finalizer?.name || "-"} • ${formatDateTime(
                                              stockOpname.finalized_at,
                                              {
                                                  dateStyle: "medium",
                                                  timeStyle: "short",
                                              }
                                          )}`
                                        : "-"}
                                </p>
                            </Link>
                        );
                    })
                ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {t("stockOpnames.empty")}
                    </div>
                )}
            </div>

            {stockOpnames.last_page > 1 && (
                <Pagination links={stockOpnames.links} />
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
