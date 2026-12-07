
import { Head, Link } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { buttonStyles } from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import Badge from "@/Components/UI/Badge";
import { IconEye, IconPlus } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import { statusMeta, stockTransferStatus } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function Index({ transfers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    return (
        <>
            <Head title={t("stockTransfers.pageTitle")} />

            <div className="space-y-6">
                <PageHeader
                    title={t("stockTransfers.pageTitle")}
                    description={t("stockTransfers.subtitle")}
                    actions={
                        can("stock-transfers-create") && (
                            <Link
                                href={route("stock-transfers.create")}
                                className={buttonStyles()}
                            >
                                <IconPlus size={18} />{t("stockTransfers.newTransfer")}</Link>
                        )
                    }
                />

                <Table.Card title={t("stockTransfers.listTitle")} className="hidden sm:block">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("stockTransfers.document")}</Table.Th>
                                <Table.Th>{t("stockTransfers.from")}</Table.Th>
                                <Table.Th>{t("stockTransfers.to")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th>{t("common.labels.item")}</Table.Th>
                                <Table.Th>{t("stockTransfers.createdAt")}</Table.Th>
                                <Table.Th className="w-24 text-center">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {transfers.data.length > 0 ? (
                                transfers.data.map((transfer) => {
                                    const status = statusMeta(stockTransferStatus, transfer.status, t);
                                    return (
                                    <Table.Tr key={transfer.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <Table.Td>
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">{transfer.document_number}</p>
                                        </Table.Td>
                                        <Table.Td>{transfer.source_warehouse?.name || "-"}</Table.Td>
                                        <Table.Td>{transfer.destination_warehouse?.name || "-"}</Table.Td>
                                        <Table.Td><Badge tone={status.tone}>{status.label}</Badge></Table.Td>
                                        <Table.Td>{transfer.items_count}</Table.Td>
                                        <Table.Td>{formatDateTime(transfer.created_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route("stock-transfers.show", transfer.id)}
                                                aria-label={t("common.a11y.viewName", { name: transfer.document_number })}
                                                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                            >
                                                <IconEye size={18} />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                    );
                                })
                            ) : (
                                <Table.Empty colSpan={7} message={<div className="text-slate-500 dark:text-slate-400">{t("stockTransfers.empty")}</div>} />
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                <div className="flex flex-col gap-3 sm:hidden">
                    {transfers.data.length ? (
                        transfers.data.map((transfer) => {
                            const status = statusMeta(
                                stockTransferStatus,
                                transfer.status,
                                t
                            );
                            return (
                                <Link
                                    key={transfer.id}
                                    href={route("stock-transfers.show", transfer.id)}
                                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                {transfer.document_number}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {formatDateTime(transfer.created_at, {
                                                    dateStyle: "medium",
                                                    timeStyle: "short",
                                                })}
                                            </p>
                                        </div>
                                        <Badge tone={status.tone}>
                                            {status.label}
                                        </Badge>
                                    </div>
                                    <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
                                        <p>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("stockTransfers.from")}:
                                            </span>{" "}
                                            <span className="font-medium">
                                                {transfer.source_warehouse?.name || "-"}
                                            </span>
                                        </p>
                                        <p>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("stockTransfers.to")}:
                                            </span>{" "}
                                            <span className="font-medium">
                                                {transfer.destination_warehouse?.name || "-"}
                                            </span>
                                        </p>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t("common.labels.item")}: {transfer.items_count}
                                    </p>
                                </Link>
                            );
                        })
                    ) : (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                            {t("stockTransfers.empty")}
                        </div>
                    )}
                </div>

                {transfers.last_page > 1 && <Pagination links={transfers.links} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
