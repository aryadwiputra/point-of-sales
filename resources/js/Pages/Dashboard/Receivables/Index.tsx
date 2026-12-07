import { useEffect, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import type { Paginated } from "@/Types";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconAlertCircle,
    IconChartBar,
    IconUsers,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import Pagination from "@/Components/App/Pagination";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Badge from "@/Components/UI/Badge";
import { formatCurrency, formatDate } from "@/Utils/format";
import { receivableStatus, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function ReceivablesIndex({
    receivables,
    filters = {},
}: {
    receivables: Paginated<{
        id: number;
        invoice: string;
        transaction_id?: number | null;
        customer?: { name: string } | null;
        total: number;
        remaining: number;
        status: string;
        due_date?: string | null;
    }>;
    filters?: { invoice?: string; status?: string };
}) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.invoice || "");
    const [status, setStatus] = useState(filters.status || "");
    const [activeTab, setActiveTab] = useState("list");
    const [agingData, setAgingData] = useState(null);
    const [loadingAging, setLoadingAging] = useState(false);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    useEffect(() => {
        if (activeTab !== "aging" || agingData) return;
        setLoadingAging(true);
        fetch(route("receivables.aging"))
            .then((res) => res.json())
            .then((data) => {
                setAgingData(data);
                setLoadingAging(false);
            })
            .catch(() => {
                setLoadingAging(false);
                toast.error(t("receivables.agingLoadFailed"));
            });
    }, [activeTab, agingData, t]);

    const applyFilter = (e) => {
        e.preventDefault();
        router.get(
            route("receivables.index"),
            { invoice: search, status },
            { preserveScroll: true, preserveState: true }
        );
    };

    const rows = receivables?.data || [];

    return (
        <>
            <Head title={t("receivables.notaBarang")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("receivables.notaBarangReceivable")}
                    description={t("receivables.subtitle")}
                    actions={
                        <>
                            <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
                                <Button
                                    variant={activeTab === "list" ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setActiveTab("list")}
                                >{t("receivables.list")}</Button>
                                <Button
                                    variant={activeTab === "aging" ? "secondary" : "ghost"}
                                    size="sm"
                                    onClick={() => setActiveTab("aging")}
                                >
                                    <IconChartBar size={16} />{t("receivables.aging")}</Button>
                            </div>
                            <Link
                                href={route("transactions.index")}
                                className={buttonStyles({ variant: "primary" })}
                            >{t("receivables.createFromPos")}</Link>
                        </>
                    }
                />

                {activeTab === "aging" ? (
                    <div className="space-y-6">
                        {loadingAging ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                            </div>
                        ) : agingData ? (
                            <>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{t("receivables.totalReceivable")}</p>
                                        <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(agingData.collection_rate?.total_receivables_amount || 0)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{t("receivables.alreadyPaid")}</p>
                                        <p className="mt-2 text-2xl font-bold text-success-600">
                                            {formatCurrency(agingData.collection_rate?.total_paid_amount || 0)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{t("receivables.collectionRate")}</p>
                                        <p className="mt-2 text-2xl font-bold text-primary-600">
                                            {agingData.collection_rate?.collection_rate || 0}%
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{t("receivables.paidOfTotal")}</p>
                                        <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                            {agingData.collection_rate?.paid_count || 0} / {agingData.collection_rate?.total_count || 0}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                                    <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">{t("receivables.agingReceivable")}</h3>
                                        <div className="space-y-3">
                                            {agingData.aging_summary?.map((bucket) => {
                                                const bucketColors = {
                                                    current: "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400",
                                                    "0-30": "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400",
                                                    "31-60": "bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-300",
                                                    "61-90": "bg-warning-100 text-warning-700 dark:bg-warning-950/30 dark:text-warning-300",
                                                    "90+": "bg-danger-100 text-danger-700 dark:bg-danger-950/30 dark:text-danger-300",
                                                };
                                                const bucketLabels = {
                                                    current: t("receivables.agingNotDue"),
                                                    "0-30": t("receivables.aging1to30"),
                                                    "31-60": t("receivables.aging31to60"),
                                                    "61-90": t("receivables.aging61to90"),
                                                    "90+": t("receivables.aging90plus"),
                                                };
                                                return (
                                                    <div key={bucket.bucket} className="flex items-center justify-between">
                                                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${bucketColors[bucket.bucket] || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
                                                            {bucketLabels[bucket.bucket] || bucket.bucket}
                                                        </span>
                                                        <div className="text-right">
                                                            <p className="text-sm font-bold text-slate-800 dark:text-white">{formatCurrency(bucket.remaining)}</p>
                                                            <p className="text-xs text-slate-500">{t("receivables.noteCount", { count: bucket.count })}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="md:col-span-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                            <IconUsers size={20} />{t("receivables.topCustomer")}</h3>
                                        <div className="space-y-3">
                                            {agingData.top_customers?.length > 0 ? (
                                                agingData.top_customers.map((customer) => (
                                                    <div key={customer.id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                                        <div>
                                                            <p className="font-medium text-slate-800 dark:text-white">{customer.name}</p>
                                                            <p className="text-xs text-slate-500">{t("receivables.receivable")}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="font-semibold text-warning-600">{formatCurrency(customer.remaining)}</p>
                                                            <p className="text-xs text-slate-500">{t("common.labels.totalColon")} {formatCurrency(customer.total_receivable)}</p>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-sm text-slate-500 text-center py-4">{t("receivables.emptyReceivable")}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : null}
                    </div>
                ) : (
                    <>
                        <form
                            onSubmit={applyFilter}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
                        >
                            <Field label={t("payables.search")}>
                                <SearchInput
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t("receivables.searchInvoice")}
                                />
                            </Field>
                            <Field label={t("common.labels.status")}>
                                <Select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                >
                                    <option value="">{t("common.labels.allStatus")}</option>
                                    <option value="unpaid">{t("payables.statusUnpaid")}</option>
                                    <option value="partial">{t("payables.statusPartial")}</option>
                                    <option value="paid">{t("payables.statusPaid")}</option>
                                    <option value="overdue">{t("payables.dueDate")}</option>
                                </Select>
                            </Field>
                            <Button type="submit" fullWidth>{t("payables.apply")}</Button>
                        </form>

                        <Table.Card title={t("receivables.listTitle")} className="hidden sm:block">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("common.labels.invoice")}</Table.Th>
                                        <Table.Th>{t("customers.title")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.total")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.remaining")}</Table.Th>
                                        <Table.Th align="right">{t("payables.dueDate")}</Table.Th>
                                        <Table.Th align="center">{t("common.labels.status")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {rows.length > 0 ? (
                                        rows.map((item) => (
                                            <Table.Tr key={item.id}>
                                                <Table.Td>
                                                    <Link
                                                        href={route("receivables.show", item.id)}
                                                        className="font-semibold text-slate-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                                                    >
                                                        {item.invoice}
                                                    </Link>
                                                    {item.transaction_id && (
                                                        <p className="text-[11px] text-slate-500">
                                                            POS #{item.transaction_id}
                                                        </p>
                                                    )}
                                                </Table.Td>
                                                <Table.Td>{item.customer?.name || t("common.labels.generalCustomer")}</Table.Td>
                                                <Table.Td align="right">{formatCurrency(item.total)}</Table.Td>
                                                <Table.Td align="right">
                                                    <span className="font-semibold text-primary-600 dark:text-primary-400">
                                                        {formatCurrency(item.remaining)}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td align="right">{formatDate(item.due_date)}</Table.Td>
                                                <Table.Td align="center">
                                                    <Badge tone={statusMeta(receivableStatus, item.status, t).tone}>
                                                        {statusMeta(receivableStatus, item.status, t).label}
                                                    </Badge>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))
                                    ) : (
                                        <Table.Empty colSpan={6} message={t("receivables.emptyNota")}>
                                            <IconAlertCircle size={32} className="mx-auto text-slate-400" />
                                        </Table.Empty>
                                    )}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>

                        <div className="flex flex-col gap-3 sm:hidden">
                            {rows.length ? (
                                rows.map((item) => {
                                    const status = statusMeta(
                                        receivableStatus,
                                        item.status,
                                        t
                                    );
                                    return (
                                        <Link
                                            key={item.id}
                                            href={route("receivables.show", item.id)}
                                            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                        {item.invoice}
                                                    </p>
                                                    {item.transaction_id && (
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            POS #{item.transaction_id}
                                                        </p>
                                                    )}
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t("common.labels.dueDateColon")}{" "}
                                                        {formatDate(item.due_date)}
                                                    </p>
                                                </div>
                                                <Badge tone={status.tone}>
                                                    {status.label}
                                                </Badge>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t("common.labels.customerSingular")}
                                                    </p>
                                                    <p className="font-medium">
                                                        {item.customer?.name ||
                                                            t("common.labels.generalCustomer")}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t("common.labels.total")}
                                                    </p>
                                                    <p className="font-medium">
                                                        {formatCurrency(item.total)}
                                                    </p>
                                                </div>
                                            </div>
                                            <p className="text-right text-sm font-semibold text-primary-600 dark:text-primary-400">
                                                {t("payables.remainingAmount", {
                                                    amount: formatCurrency(item.remaining),
                                                })}
                                            </p>
                                        </Link>
                                    );
                                })
                            ) : (
                                <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                                    {t("receivables.emptyNota")}
                                </div>
                            )}
                        </div>

                        <Pagination links={receivables?.links} />
                    </>
                )}
            </div>
        </>
    );
}

ReceivablesIndex.layout = (page) => <DashboardLayout children={page} />;
