import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { statusMeta, supplierReturnStatus } from "@/Utils/status";
import {
    IconArrowLeft,
    IconCheck,
    IconCircleX,
    IconTruckReturn,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Show({ return: ret }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const canEdit = can("supplier-returns-update");
    const returnStatus = statusMeta(supplierReturnStatus, ret.status, t);

    const completeReturn = () => {
        router.post(route("supplier-returns.complete", ret.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("supplierReturns.completeSuccess")),
            onError: () => toast.error(t("supplierReturns.completeFailed")),
        });
    };

    const cancelReturn = () => {
        router.post(route("supplier-returns.cancel", ret.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("supplierReturns.cancelSuccess")),
            onError: () => toast.error(t("supplierReturns.cancelFailed")),
        });
    };

    const total = ret.items?.reduce((sum, item) => sum + item.qty_returned * item.unit_price, 0) || 0;

    return (
        <>
            <Head title={ret.document_number} />
            <div className="mb-6">
                <Link
                    href={route("supplier-returns.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("supplierReturns.backToList")}</Link>
                <PageHeader
                    title={
                        <span className="inline-flex items-center gap-2">
                            {ret.document_number}
                            <Badge tone={returnStatus.tone}>{returnStatus.label}</Badge>
                        </span>
                    }
                    description={t("supplierReturns.detailDescription", {
                        supplier: ret.supplier?.name || "-",
                        creator: ret.creator?.name || "-",
                        date: formatDateTime(ret.created_at, {
                            dateStyle: "medium",
                            timeStyle: "short",
                        }),
                    })}
                    actions={
                        ret.status === "draft" && canEdit && (
                            <>
                                <Button
                                    type="button"
                                    onClick={completeReturn}
                                >
                                    <IconCheck size={18} />{t("supplierReturns.completeReturn")}</Button>
                                <Button
                                    type="button"
                                    variant="danger"
                                    onClick={() => setConfirmingCancel(true)}
                                >
                                    <IconCircleX size={18} />{t("common.buttons.cancelAction")}</Button>
                            </>
                        )
                    }
                >
                    {ret.returned_at && (
                        <p className="text-sm text-slate-500">
                            Diselesaikan: {formatDateTime(ret.returned_at, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                    )}
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Table.Card title={t("supplierReturns.itemsTitle")}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("products.title")}</Table.Th>
                                    <Table.Th>{t("supplierReturns.qtyReturned")}</Table.Th>
                                    <Table.Th>{t("common.labels.price")}</Table.Th>
                                    <Table.Th>{t("common.labels.subtotal")}</Table.Th>
                                    <Table.Th>{t("supplierReturns.reason")}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {ret.items?.length > 0 ? (
                                    ret.items.map((item) => (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-slate-800 dark:text-slate-200">
                                                    {item.product?.title || t("common.labels.productHash", { id: item.product_id })}
                                                </p>
                                                <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                            </Table.Td>
                                            <Table.Td className="font-semibold">{item.qty_returned}</Table.Td>
                                            <Table.Td>{formatCurrency(item.unit_price)}</Table.Td>
                                            <Table.Td className="font-semibold">
                                                {formatCurrency(item.qty_returned * item.unit_price)}
                                            </Table.Td>
                                            <Table.Td className="text-xs text-slate-500">{item.reason || "-"}</Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={5} message={
                                        <div className="text-slate-500 dark:text-slate-400">{t("supplierReturns.noItems")}</div>
                                    }>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                            <IconTruckReturn size={28} className="text-slate-400" />
                                        </div>
                                    </Table.Empty>
                                )}
                            </Table.Tbody>
                        </Table>
                        {ret.items?.length > 0 && (
                            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-slate-500">{t("supplierReturns.totalReturn")}</p>
                                    <p className="text-xl font-bold text-danger-600">{formatCurrency(total)}</p>
                                </div>
                            </div>
                        )}
                    </Table.Card>
                </div>

                <div className="space-y-6">
                    {ret.notes && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.note")}</h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{ret.notes}</p>
                        </div>
                    )}

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.information")}</h2>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("supplierReturns.document")}</span>
                                <span className="font-semibold text-slate-800 dark:text-white">{ret.document_number}</span>
                            </div>
                            {ret.goodsReceiving && (
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("supplierReturns.grReference")}</span>
                                    <Link
                                        href={route("goods-receivings.show", ret.goodsReceiving.id)}
                                        className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                    >
                                        {ret.goodsReceiving.document_number}
                                    </Link>
                                </div>
                            )}
                            {ret.payable && (
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("supplierReturns.payableTitle")}</span>
                                    <Link
                                        href={route("payables.show", ret.payable.id)}
                                        className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                    >
                                        {formatCurrency(ret.payable.total)} (Sisa: {formatCurrency(ret.payable.total - ret.payable.paid)})
                                    </Link>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("suppliers.singular")}</span>
                                <span className="font-semibold text-slate-800 dark:text-white">{ret.supplier?.name || "-"}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">{t("supplierReturns.createdAt")}</span>
                                <span className="text-slate-800 dark:text-white">{formatDateTime(ret.created_at, { dateStyle: "medium", timeStyle: "short" })}</span>
                            </div>
                            {ret.returned_at && (
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("supplierReturns.completedAt")}</span>
                                    <span className="text-slate-800 dark:text-white">{formatDateTime(ret.returned_at, { dateStyle: "medium", timeStyle: "short" })}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmingCancel}
                onClose={() => setConfirmingCancel(false)}
                onConfirm={() => {
                    setConfirmingCancel(false);
                    cancelReturn();
                }}
                title={t("supplierReturns.cancelTitle")}
                description={t("supplierReturns.cancelDescription", { document: ret.document_number })}
                confirmLabel={t("common.buttons.cancelAction")}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
