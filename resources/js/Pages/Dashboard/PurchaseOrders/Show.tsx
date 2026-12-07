import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { purchaseOrderStatus, statusMeta } from "@/Utils/status";
import {
    IconArrowLeft,
    IconCheck,
    IconCircleX,
    IconPackage,
    IconTruckDelivery,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Show({ order }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const canEdit = can("purchase-orders-update");
    const canCreateReceiving = can("goods-receivings-create");
    const orderStatus = statusMeta(purchaseOrderStatus, order.status, t);

    const placeOrder = () => {
        router.post(route("purchase-orders.place", order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("purchaseOrders.orderSuccess")),
            onError: () => toast.error(t("purchaseOrders.orderFailed")),
        });
    };

    const cancelOrder = () => {
        router.post(route("purchase-orders.cancel", order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("purchaseOrders.cancelSuccess")),
            onError: () => toast.error(t("purchaseOrders.cancelFailed")),
        });
    };

    const canPlace = order.status === "draft" && canEdit;
    const canCancel = ["draft", "ordered", "partial_received"].includes(order.status) && canEdit;

    return (
        <>
            <Head title={order.document_number} />
            <div className="mb-6">
                <Link
                    href={route("purchase-orders.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("purchaseOrders.backToList")}</Link>
                <PageHeader
                    title={
                        <span className="inline-flex items-center gap-2">
                            {order.document_number}
                            <Badge tone={orderStatus.tone}>{orderStatus.label}</Badge>
                        </span>
                    }
                    description={
                        <>
                            {t("common.labels.supplierColon")} {order.supplier?.name || "-"} &bull; {t("common.labels.createdByWithName", { name: order.creator?.name || "-" })} &bull; {formatDateTime(order.created_at, { dateStyle: "medium", timeStyle: "short" })}
                        </>
                    }
                    actions={
                        <>
                            {canPlace && (
                                <Button
                                    type="button"
                                    onClick={placeOrder}
                                >
                                    <IconCheck size={18} />{t("purchaseOrders.orderToSupplier")}</Button>
                            )}
                            {canCancel && (
                                <Button
                                    type="button"
                                    variant="danger"
                                    onClick={() => setConfirmingCancel(true)}
                                >
                                    <IconCircleX size={18} />{t("purchaseOrders.cancelPO")}</Button>
                            )}
                            {canCreateReceiving && ["ordered", "partial_received"].includes(order.status) && (
                                <Link
                                    href={route("goods-receivings.create", { purchase_order_id: order.id })}
                                    className={buttonStyles()}
                                >
                                    <IconTruckDelivery size={18} />{t("purchaseOrders.receiveGoods")}</Link>
                            )}
                        </>
                    }
                >
                    {order.ordered_at && (
                        <p className="text-sm text-slate-500">Dipesan: {formatDateTime(order.ordered_at, { dateStyle: "medium", timeStyle: "short" })}</p>
                    )}
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Table.Card title={t("purchaseOrders.itemsTitleShow")}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("products.title")}</Table.Th>
                                    <Table.Th>{t("purchaseOrders.qtyOrdered")}</Table.Th>
                                    <Table.Th>{t("goodsReceivings.qtyReceived")}</Table.Th>
                                    <Table.Th>{t("common.labels.remaining")}</Table.Th>
                                    <Table.Th>{t("purchaseOrders.unitPrice")}</Table.Th>
                                    <Table.Th>{t("common.labels.subtotal")}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {order.items.length > 0 ? (
                                    order.items.map((item) => {
                                        const remaining = item.qty_ordered - item.qty_received;
                                        return (
                                            <Table.Tr key={item.id}>
                                                <Table.Td>
                                                    <p className="font-medium text-slate-800 dark:text-slate-200">
                                                        {item.product?.title || t("common.labels.productHash", { id: item.product_id })}
                                                    </p>
                                                    <p className="text-xs text-slate-500">{item.product?.sku || "-"}</p>
                                                </Table.Td>
                                                <Table.Td>{item.qty_ordered}</Table.Td>
                                                <Table.Td>{item.qty_received}</Table.Td>
                                                <Table.Td>
                                                    <span className={`font-semibold ${remaining > 0 ? "text-warning-600" : "text-success-600"}`}>
                                                        {remaining}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td>{formatCurrency(item.unit_price)}</Table.Td>
                                                <Table.Td className="font-semibold">{formatCurrency(item.qty_ordered * item.unit_price)}</Table.Td>
                                            </Table.Tr>
                                        );
                                    })
                                ) : (
                                    <Table.Empty colSpan={6} message={
                                        <div className="text-slate-500 dark:text-slate-400">{t("purchaseOrders.noItems")}</div>
                                    }>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                            <IconPackage size={28} className="text-slate-400" />
                                        </div>
                                    </Table.Empty>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>

                    {order.goods_receivings?.length > 0 && (
                        <Table.Card title={t("purchaseOrders.receivingHistory")}>
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("supplierReturns.document")}</Table.Th>
                                        <Table.Th>{t("goodsReceivings.receivedDate")}</Table.Th>
                                        <Table.Th>{t("common.labels.item")}</Table.Th>
                                        <Table.Th>{t("common.labels.action")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {order.goods_receivings.map((gr) => (
                                        <Table.Tr key={gr.id}>
                                            <Table.Td className="font-medium">{gr.document_number}</Table.Td>
                                            <Table.Td>{formatDateTime(gr.received_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                            <Table.Td>{gr.items?.length || 0}</Table.Td>
                                            <Table.Td>
                                                <Link
                                                    href={route("goods-receivings.show", gr.id)}
                                                    className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                                >{t("auditLogs.detail")}</Link>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.Card>
                    )}
                </div>

                <div className="space-y-6">
                    {order.notes && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.note")}</h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{order.notes}</p>
                        </div>
                    )}

                    {order.payable && (
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{t("supplierReturns.payableTitle")}</h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("supplierReturns.document")}</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{order.payable.document_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("common.labels.total")}</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.payable.total)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">{t("purchaseOrders.paid")}</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">{formatCurrency(order.payable.paid)}</span>
                                </div>
                                <Link
                                    href={route("payables.show", order.payable.id)}
                                    className="mt-3 inline-flex text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                >{t("purchaseOrders.viewPayable")}</Link>
                            </div>
                        </div>
                    )}

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("common.labels.information")}</h2>
                        <div className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                                <p className="font-medium text-slate-700 dark:text-slate-200">{t("purchaseOrders.flowTitle")}</p>
                                <ul className="mt-2 space-y-2">
                                    <li>{t("purchaseOrders.flowStep1")}</li>
                                    <li>{t("purchaseOrders.flowStep2")}</li>
                                    <li>{t("purchaseOrders.flowStep3")}</li>
                                    <li>{t("purchaseOrders.flowStep4")}</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmingCancel}
                onClose={() => setConfirmingCancel(false)}
                onConfirm={() => {
                    setConfirmingCancel(false);
                    cancelOrder();
                }}
                title={t("purchaseOrders.cancelTitle")}
                description={t("purchaseOrders.cancelDescription", { document: order.document_number })}
                confirmLabel={t("purchaseOrders.cancelPO")}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
