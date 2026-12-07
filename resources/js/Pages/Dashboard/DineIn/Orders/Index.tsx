import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import { dineOrderStatus, statusMeta } from "@/Utils/status";
import { Head, Link, router } from "@inertiajs/react";
import Button, { buttonStyles } from "@/Components/UI/Button";
import {
    IconClock,
    IconCheck,
    IconX,
    IconDatabaseOff,
    IconArmchair,
} from "@tabler/icons-react";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import PromptDialog from "@/Components/UI/PromptDialog";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import { formatCurrency, formatDateTime } from "@/Utils/format";
const STATUS_ICONS = {
    submitted: IconClock,
    accepted: IconCheck,
    completed: IconCheck,
    rejected: IconX,
    cancelled: IconX,
};

const PAY_CONFIG = {
    pay_at_counter: { labelKey: "dineIn.payAtCounter", color: "text-slate-600 dark:text-slate-400" },
};

export default function Index({ orders }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canProcess = can("dine-orders-process");
    const [confirmingOrder, setConfirmingOrder] = useState(null);
    const [rejectingOrder, setRejectingOrder] = useState(null);

    const handleAccept = (order) => setConfirmingOrder(order);
    const handleReject = (order) => setRejectingOrder(order);

    const confirmAccept = () => {
        if (!confirmingOrder) return;
        router.post(
            route("dine-orders.accept", confirmingOrder.id),
            {},
            {
                onSuccess: () => toast.success(t("dineIn.orderAccepted")),
                onError: () => toast.error(t("dineIn.orderAcceptFailed")),
                onFinish: () => setConfirmingOrder(null),
            }
        );
    };

    const confirmReject = (reason) => {
        if (!rejectingOrder) return;
        router.post(
            route("dine-orders.reject", rejectingOrder.id),
            { reason },
            {
                onSuccess: () => toast.success(t("dineIn.orderRejected")),
                onError: () => toast.error(t("dineIn.orderRejectFailed")),
                onFinish: () => setRejectingOrder(null),
            }
        );
    };

    return (
        <>
            <Head title={t("dineIn.ordersTitle")} />

            <PageHeader
                className="mb-6"
                title={t("dineIn.ordersTitle")}
                description={t("dineIn.ordersShown", { count: orders.length })}
            />

            {orders.length > 0 ? (
                <div className="space-y-4">
                    {orders.map((order) => {
                        const status = statusMeta(dineOrderStatus, order.status, t);
                        const StatusIcon = STATUS_ICONS[order.status] ?? IconClock;
                        const pay = PAY_CONFIG[order.payment_option] ?? { label: order.payment_option, color: "text-slate-500" };
                        const payLabel = pay.labelKey ? t(pay.labelKey) : pay.label;

                        return (
                            <div
                                key={order.id}
                                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                            >
                                <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                    {order.table?.name ?? t("dineIn.table")}
                                                </span>
                                                <Badge tone={status.tone} className="gap-1 px-2.5 py-0.5 font-medium">
                                                    <StatusIcon size={12} />
                                                    {status.label}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                                                <span>{order.item_count} item</span>
                                                <span>Subtotal: {formatCurrency(order.subtotal ?? 0)}</span>
                                                <span className={pay.color}>{payLabel}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {canProcess && order.status === "submitted" && (
                                                <>
                                                    <Button
                                                        onClick={() => handleAccept(order)}
                                                        className="bg-success-500 text-white hover:bg-success-600"
                                                    >
                                                        <IconCheck size={16} strokeWidth={1.5} />{t("dineIn.accept")}</Button>
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => handleReject(order)}
                                                        className="border-danger-200 text-danger-600 hover:bg-danger-50 dark:border-danger-800 dark:text-danger-400"
                                                    >
                                                        <IconX size={16} strokeWidth={1.5} />{t("dineIn.reject")}</Button>
                                                </>
                                            )}
                                            {order.dine_session_id && ["accepted", "completed"].includes(order.status) && (
                                                <Link
                                                    href={route("dine-tables.index")}
                                                    className={buttonStyles({
                                                        variant: "secondary",
                                                        className:
                                                            "border-primary-200 text-primary-600 hover:bg-primary-50 dark:border-primary-800 dark:text-primary-400",
                                                    })}
                                                >
                                                    <IconArmchair size={16} strokeWidth={1.5} />{t("dineIn.viewTableBill")}</Link>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4">
                                    <div className="space-y-2">
                                        {(order.items ?? []).map((item) => (
                                            <div key={item.id} className="flex justify-between items-center py-2 border-b border-slate-50 dark:border-slate-800 last:border-0">
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {item.product?.title ?? t("products.title")}
                                                    </p>
                                                    {item.note && (
                                                        <p className="text-xs text-slate-400 mt-0.5">{t("common.labels.noteColon")} {item.note}</p>
                                                    )}
                                                    {item.bill && (
                                                        <p className="text-[11px] text-slate-400">
                                                            Bill {item.bill.sequence} · {item.bill.status}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm text-slate-700 dark:text-slate-300">
                                                        {item.qty}x {formatCurrency(item.price)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {order.notes && (
                                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                <span className="font-medium">{t("dineIn.notesLabel")}</span> {order.notes}
                                            </p>
                                        </div>
                                    )}

                                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                                        <span className="text-xs text-slate-400">
                                            {formatDateTime(order.created_at, {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            })}
                                        </span>
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            Total: {formatCurrency(order.subtotal ?? 0)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">{t("dineIn.noOrdersTitle")}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("dineIn.noOrdersHint")}</p>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(confirmingOrder)}
                onClose={() => setConfirmingOrder(null)}
                onConfirm={confirmAccept}
                title={t("dineIn.acceptOrder")}
                description={t("dineIn.acceptConfirm")}
                confirmLabel={t("dineIn.accept")}
                variant="primary"
            />

            <PromptDialog
                open={Boolean(rejectingOrder)}
                onClose={() => setRejectingOrder(null)}
                onSubmit={confirmReject}
                title={t("dineIn.rejectOrder")}
                description={t("dineIn.rejectReason")}
                label={t("dineIn.reason")}
                placeholder={t("dineIn.optional")}
                confirmLabel={t("dineIn.reject")}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
