
import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { IconArrowLeft, IconSend, IconCheck, IconX } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import { formatDateTime } from "@/Utils/format";
import { statusMeta, stockTransferStatus } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function Show({ transfer }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [pendingAction, setPendingAction] = useState(null);
    const transferStatus = statusMeta(stockTransferStatus, transfer.status, t);

    const confirmAction = (action, label) => {
        setPendingAction({ action, label });
    };

    const submitPendingAction = () => {
        if (!pendingAction) return;
        router.post(route(`stock-transfers.${pendingAction.action}`, transfer.id));
        setPendingAction(null);
    };

    return (
        <>
            <Head title={`Transfer ${transfer.document_number}`} />

            <div className="space-y-6">
                <div>
                    <Link href={route("stock-transfers.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                        <IconArrowLeft size={16} />{t("stockTransfers.backToList")}</Link>
                    <PageHeader
                        title={transfer.document_number}
                        actions={<Badge tone={transferStatus.tone} className="px-3 py-1.5 text-sm">{transferStatus.label}</Badge>}
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("stockTransfers.detailTitle")}</h2>
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("stockTransfers.sourceWarehouse")}</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.source_warehouse?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("stockTransfers.targetWarehouse")}</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.destination_warehouse?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("stockOpnames.createdBy")}</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{transfer.creator?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("stockTransfers.createdOn")}</p>
                                <p className="mt-1 text-sm text-slate-900 dark:text-white">{formatDateTime(transfer.created_at)}</p>
                            </div>
                            {transfer.completed_at && (
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("stockTransfers.completed")}</p>
                                    <p className="mt-1 text-sm text-slate-900 dark:text-white">{formatDateTime(transfer.completed_at)}</p>
                                </div>
                            )}
                            <div className="sm:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("common.labels.note")}</p>
                                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{transfer.notes || "-"}</p>
                            </div>
                        </div>

                        <h3 className="mt-6 text-base font-semibold text-slate-900 dark:text-white">{t("stockTransfers.itemsTitle")}</h3>
                        <Table className="mt-3">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("products.title")}</Table.Th>
                                        <Table.Th align="right">{t("common.labels.quantity")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {transfer.items.map((item) => (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">{item.product?.title || "-"}</p>
                                                <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                            </Table.Td>
                                            <Table.Td align="right" className="font-medium">{item.qty}</Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                    </div>

                    <div className="space-y-4">
                        {transfer.status === "draft" && (
                            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.action")}</h2>
                                <div className="mt-4 space-y-3">
                                    {can("stock-transfers-send") && (
                                        <Button fullWidth onClick={() => confirmAction("send", "mengirim")}>
                                            <IconSend size={18} />{t("stockTransfers.sendGoods")}</Button>
                                    )}
                                    {can("stock-transfers-cancel") && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction("cancel", "membatalkan")}>
                                            <IconX size={18} />{t("common.buttons.cancelAction")}</Button>
                                    )}
                                </div>
                            </div>
                        )}

                        {transfer.status === "in_transit" && (
                            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.action")}</h2>
                                <div className="mt-4 space-y-3">
                                    {can("stock-transfers-receive") && (
                                        <Button fullWidth onClick={() => confirmAction("receive", "menerima")}>
                                            <IconCheck size={18} />{t("stockTransfers.receiveGoods")}</Button>
                                    )}
                                    {can("stock-transfers-cancel") && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction("cancel", "membatalkan")}>
                                            <IconX size={18} />{t("stockTransfers.cancelAndReturn")}</Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={submitPendingAction}
                title={t("stockTransfers.confirmTransfer")}
                description={pendingAction ? `Yakin ingin ${pendingAction.label} transfer ini?` : ""}
                confirmLabel={t("common.buttons.yesContinue")}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
