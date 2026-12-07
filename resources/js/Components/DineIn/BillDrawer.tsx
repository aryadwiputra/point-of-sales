import { useEffect, useState } from "react";
import { router } from "@inertiajs/react";
import {
    IconTrash,
    IconArrowsSplit,
    IconCash,
    IconPlus,
} from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import Drawer from "@/Components/UI/Drawer";
import PromptDialog from "@/Components/UI/PromptDialog";
import SplitBillModal from "@/Components/DineIn/SplitBillModal";
import MergeTableModal from "@/Components/DineIn/MergeTableModal";
import MoveTableModal from "@/Components/DineIn/MoveTableModal";
import SettleBillModal from "@/Components/DineIn/SettleBillModal";
import toast from "react-hot-toast";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";
import { dineBillStatus, statusMeta } from "@/Utils/status";

const durationFor = (openedAt) => {
    if (!openedAt) return "-";
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(openedAt).getTime()) / 60000));
    return `${Math.floor(minutes / 60)}j ${minutes % 60}m`;
};

export default function BillDrawer({
    session,
    tables = [],
    sessions = [],
    customers = [],
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    selectedBillId,
    onSelectBill,
    onClose,
}) {
    const { t } = useTranslation();
    const [splitBill, setSplitBill] = useState(null);
    const [mergeOpen, setMergeOpen] = useState(false);
    const [moveOpen, setMoveOpen] = useState(false);
    const [settleOpen, setSettleOpen] = useState(false);
    const [voidTarget, setVoidTarget] = useState(null);
    const bills = session?.bills ?? [];
    const activeBills = bills.filter((bill) => ["open", "pending_approval"].includes(bill.status));
    const selectedBill = bills.find((bill) => bill.id === selectedBillId) ?? activeBills[0] ?? bills[0];

    useEffect(() => {
        if (!selectedBill && activeBills.length > 0) {
            onSelectBill(activeBills[0].id);
        }
    }, [selectedBill, activeBills, onSelectBill]);

    if (!session) return null;

    const voidItem = (item) => setVoidTarget(item);

    const confirmVoid = (reason) => {
        if (!voidTarget) return;

        router.delete(route("dine-bills.void-item", [selectedBill.id, voidTarget.id]), {
            data: { reason },
            preserveScroll: true,
            onSuccess: () => toast.success(t("dineIn.voidedItem")),
            onError: () => toast.error(t("dineIn.voidFailed")),
            onFinish: () => setVoidTarget(null),
        });
    };

    return (
        <>
            <Drawer
                open={Boolean(session)}
                onClose={onClose}
                title={session.table?.name ?? t("dineIn.table")}
                description={t("dineIn.guestsSummary", {
                    count: session.guest_count ?? "-",
                    duration: durationFor(session.opened_at),
                })}
                size="xl"
                footer={
                    selectedBill ? (
                        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-5">
                            <Button
                                variant="secondary"
                                onClick={() => router.visit(route("transactions.index"))}
                            >
                                <IconPlus size={16} />{t("dineIn.addItem")}</Button>
                            <Button variant="secondary" onClick={() => setMoveOpen(true)}>{t("dineIn.move")}</Button>
                            <Button
                                variant="secondary"
                                onClick={() => setSplitBill(selectedBill)}
                                disabled={selectedBill.status !== "open"}
                            >
                                <IconArrowsSplit size={16} />{t("dineIn.split")}</Button>
                            <Button variant="secondary" onClick={() => setMergeOpen(true)}>{t("dineIn.merge")}</Button>
                            <Button onClick={() => setSettleOpen(true)}>
                                <IconCash size={16} />{t("receipt.pay")}</Button>
                        </div>
                    ) : null
                }
            >
                <div className="space-y-4">
                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{t("receipt.invoice")}</p>
                        <div className="space-y-2">
                            {bills.map((bill) => (
                                <Button
                                    key={bill.id}
                                    variant="secondary"
                                    fullWidth
                                    onClick={() => onSelectBill(bill.id)}
                                    className={`!h-auto justify-between p-3 text-left ${
                                        selectedBill?.id === bill.id
                                            ? "border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                                            : ""
                                    }`}
                                >
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        Bill {bill.sequence} · {statusMeta(dineBillStatus, bill.status, t).label} · {(bill.items ?? []).length} item
                                    </span>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        {formatCurrency(bill.grand_total)}
                                    </span>
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div>
                        {!selectedBill ? (
                            <p className="text-sm text-slate-500">{t("dineIn.noBills")}</p>
                        ) : (
                            <div className="space-y-2">
                                {(selectedBill.items ?? []).map((item) => (
                                    <div
                                        key={item.id}
                                        className={`rounded-xl border p-3 ${
                                            item.voided_at
                                                ? "border-slate-200 opacity-60 dark:border-slate-700"
                                                : "border-slate-200 dark:border-slate-700"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {item.product?.title ?? t("products.title")}
                                                    {item.voided_at && (
                                                        <span className="ml-2 text-xs font-normal text-danger-500">{t("receipt.voided")}</span>
                                                    )}
                                                </p>
                                                {(item.modifiers ?? []).map((modifier, index) => (
                                                    <p
                                                        key={`${modifier.id ?? modifier.name}-${index}`}
                                                        className="text-[11px] text-slate-500"
                                                    >
                                                        + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                                                        {modifier.name}
                                                    </p>
                                                ))}
                                                {item.note && (
                                                    <p className="text-[11px] italic text-slate-500">{t("common.labels.noteColon")} {item.note}</p>
                                                )}
                                                <p className="text-xs text-slate-500">
                                                    {item.qty} × {formatCurrency(item.price)}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {formatCurrency(Number(item.price) * Number(item.qty))}
                                                </p>
                                                {!item.voided_at && selectedBill.status === "open" && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => voidItem(item)}
                                                        className="mt-2 text-danger-600"
                                                    >
                                                        <IconTrash size={14} />{t("dineIn.voidItem")}</Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Drawer>

            <SplitBillModal
                show={Boolean(splitBill)}
                bill={splitBill}
                onClose={() => setSplitBill(null)}
            />

            <MergeTableModal
                show={mergeOpen}
                session={session}
                sessions={sessions}
                onClose={() => setMergeOpen(false)}
            />
            <MoveTableModal
                show={moveOpen}
                session={session}
                tables={tables}
                onClose={() => setMoveOpen(false)}
            />
            <SettleBillModal
                show={settleOpen}
                bill={selectedBill}
                customers={customers}
                paymentGateways={paymentGateways}
                bankAccounts={bankAccounts}
                defaultPaymentGateway={defaultPaymentGateway}
                onClose={() => setSettleOpen(false)}
            />

            <PromptDialog
                open={Boolean(voidTarget)}
                onClose={() => setVoidTarget(null)}
                onSubmit={confirmVoid}
                title={t("dineIn.voidItem")}
                description={`Alasan void ${voidTarget?.product?.title ?? "item"}?`}
                label={t("dineIn.reason")}
                placeholder={t("common.labels.optional")}
                confirmLabel={t("receipt.voided")}
            />
        </>
    );
}