
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import Badge from "@/Components/UI/Badge";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import { statusMeta, supplierReturnStatus } from "@/Utils/status";
import {
    IconCirclePlus,
    IconEye,
    IconTruckReturn,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({ returns, filters, suppliers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route("supplier-returns.index"),
            { ...filters, [key]: value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <>
            <Head title={t("supplierReturns.title")} />
            <PageHeader
                className="mb-6"
                title={t("supplierReturns.title")}
                description={t("supplierReturns.subtitle")}
                actions={
                    can("supplier-returns-create") && (
                        <Link
                            href={route("supplier-returns.create")}
                            className={buttonStyles()}
                        >
                            <IconCirclePlus size={18} />{t("supplierReturns.createReturn")}</Link>
                    )
                }
            />

            <div className="mb-4 grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
                <SearchInput
                    value={filters.search || ""}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    label={t("supplierReturns.searchDocument")}
                    placeholder={t("supplierReturns.searchDocumentPlaceholder")}
                    className="md:col-span-2"
                    inputClassName="h-11"
                />
                <Field label={t("common.labels.status")}>
                    <Select
                        value={filters.status || ""}
                        onChange={(e) => handleFilterChange("status", e.target.value)}
                        className="h-11"
                    >
                        <option value="">{t("common.labels.allStatus")}</option>
                        <option value="draft">{t("purchaseOrders.status.draft")}</option>
                        <option value="completed">{t("supplierReturns.statusCompleted")}</option>
                        <option value="cancelled">{t("supplierReturns.statusCancelled")}</option>
                    </Select>
                </Field>
                <Field label={t("suppliers.singular")}>
                    <Select
                        value={filters.supplier || ""}
                        onChange={(e) => handleFilterChange("supplier", e.target.value)}
                        className="h-11"
                    >
                        <option value="">{t("supplierReturns.allSuppliers")}</option>
                        {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </Select>
                </Field>
            </div>

            <Table.Card title={t("supplierReturns.listTitle")} className="hidden sm:block">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("supplierReturns.document")}</Table.Th>
                            <Table.Th>{t("suppliers.singular")}</Table.Th>
                            <Table.Th>{t("common.labels.status")}</Table.Th>
                            <Table.Th>{t("common.labels.item")}</Table.Th>
                            <Table.Th>{t("common.labels.date")}</Table.Th>
                            <Table.Th>{t("supplierReturns.createdBy")}</Table.Th>
                            <Table.Th className="w-24 text-center">{t("common.labels.action")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {returns.data.length > 0 ? (
                            returns.data.map((ret) => {
                                const status = statusMeta(supplierReturnStatus, ret.status, t);
                                return (
                                <Table.Tr key={ret.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <Table.Td>
                                        <p className="font-semibold text-slate-800 dark:text-slate-200">{ret.document_number}</p>
                                        <p className="text-xs text-slate-500">{ret.created_at?.split("T")[0]}</p>
                                    </Table.Td>
                                    <Table.Td>{ret.supplier?.name || "-"}</Table.Td>
                                    <Table.Td><Badge tone={status.tone}>{status.label}</Badge></Table.Td>
                                    <Table.Td>{ret.items_count}</Table.Td>
                                    <Table.Td>{formatDateTime(ret.returned_at || ret.created_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                    <Table.Td>{ret.creator?.name || "-"}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route("supplier-returns.show", ret.id)}
                                            aria-label={t("common.a11y.viewName", { name: ret.document_number })}
                                            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-700 dark:hover:text-primary-400"
                                        >
                                            <IconEye size={18} />
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                                );
                            })
                        ) : (
                            <Table.Empty colSpan={7} message={
                                <div className="text-slate-500 dark:text-slate-400">{t("supplierReturns.empty")}</div>
                            }>
                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                    <IconTruckReturn size={28} className="text-slate-400" />
                                </div>
                            </Table.Empty>
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {returns.data.length ? (
                    returns.data.map((ret) => {
                        const status = statusMeta(
                            supplierReturnStatus,
                            ret.status,
                            t
                        );
                        return (
                            <Link
                                key={ret.id}
                                href={route("supplier-returns.show", ret.id)}
                                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("supplierReturns.document")}
                                        </p>
                                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                                            {ret.document_number}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {formatDateTime(
                                                ret.returned_at || ret.created_at,
                                                {
                                                    dateStyle: "medium",
                                                    timeStyle: "short",
                                                }
                                            )}
                                        </p>
                                    </div>
                                    <Badge tone={status.tone}>{status.label}</Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("suppliers.singular")}
                                        </p>
                                        <p className="font-medium">
                                            {ret.supplier?.name || "-"}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t("common.labels.item")}
                                        </p>
                                        <p className="font-medium">{ret.items_count}</p>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t("supplierReturns.createdBy")}:{" "}
                                    {ret.creator?.name || "-"}
                                </p>
                            </Link>
                        );
                    })
                ) : (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {t("supplierReturns.empty")}
                    </div>
                )}
            </div>

            {returns.last_page > 1 && <Pagination links={returns.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
