import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import { IconCheck, IconX } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function ReceivableApprovals({ pendingPayments = [] }) {
    const { t } = useTranslation();
    const [pendingAction, setPendingAction] = useState(null);

    const requestConfirmation = (action, payment) => setPendingAction({ action, payment });

    const confirm = () => {
        if (!pendingAction) return;
        const { action, payment } = pendingAction;
        router.post(route(`receivable-approvals.${action}`, payment.id), {}, {
            onSuccess: () =>
                toast.success(
                    action === "approve"
                        ? t("receivableApprovals.approved")
                        : t("receivableApprovals.rejected")
                ),
            onError: () => toast.error(t("common.labels.error")),
            onFinish: () => setPendingAction(null),
        });
    };

    return (
        <>
            <Head title={t("receivableApprovals.pageTitle")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("receivableApprovals.pageTitle")}
                    description={t("receivableApprovals.pendingCount", {
                        count: pendingPayments.length,
                    })}
                />

                {pendingPayments.length > 0 ? (
                    <div className="space-y-4">
                        {pendingPayments.map((payment) => (
                            <div
                                key={payment.id}
                                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {payment.invoice}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t("receivableApprovals.customerLabel")} {payment.customer}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {t("receivableApprovals.requestedBy")} {payment.requested_by} •{" "}
                                            {payment.requested_at
                                                ? formatDate(payment.requested_at)
                                                : "-"}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-warning-50 px-3 py-1 text-xs font-medium text-warning-600 dark:bg-warning-900/30 dark:text-warning-400">
                                        {t("receivableApprovals.pendingBadge")}
                                    </span>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                                    <span className="text-slate-500">
                                        {t("receivableApprovals.amountLabel")}{" "}
                                        <strong className="text-success-600 dark:text-success-400">
                                            {formatCurrency(payment.amount)}
                                        </strong>
                                    </span>
                                    <span className="text-slate-500">
                                        {t("receivableApprovals.methodLabel")}{" "}
                                        <strong>{payment.method || "-"}</strong>
                                    </span>
                                    {payment.paid_at && (
                                        <span className="text-slate-500">
                                            {t("common.labels.paidDate")}{" "}
                                            <strong>{formatDate(payment.paid_at)}</strong>
                                        </span>
                                    )}
                                </div>
                                {payment.note && (
                                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                        {payment.note}
                                    </p>
                                )}
                                <div className="mt-4 flex gap-3">
                                    <Button
                                        onClick={() => requestConfirmation("approve", payment)}
                                        className="bg-success-500 hover:bg-success-600"
                                    >
                                        <IconCheck size={18} />
                                        {t("receivableApprovals.approve")}
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => requestConfirmation("deny", payment)}
                                        className="border-danger-200 text-danger-600 hover:bg-danger-50 dark:border-danger-800 dark:text-danger-400"
                                    >
                                        <IconX size={18} />
                                        {t("receivableApprovals.reject")}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
                        <IconCheck size={48} className="mx-auto text-success-400 mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">
                            {t("receivableApprovals.noPending")}
                        </p>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={confirm}
                title={
                    pendingAction?.action === "approve"
                        ? t("receivableApprovals.approve")
                        : t("receivableApprovals.reject")
                }
                description={
                    pendingAction
                        ? t(
                              pendingAction.action === "approve"
                                  ? "receivableApprovals.approveConfirm"
                                  : "receivableApprovals.rejectConfirm",
                              {
                                  invoice: pendingAction.payment.invoice,
                                  amount: formatCurrency(pendingAction.payment.amount),
                              }
                          )
                        : ""
                }
                confirmLabel={
                    pendingAction?.action === "approve"
                        ? t("receivableApprovals.approve")
                        : t("receivableApprovals.reject")
                }
                variant={pendingAction?.action === "approve" ? "primary" : "danger"}
            />
        </>
    );
}

ReceivableApprovals.layout = (page) => <DashboardLayout children={page} />;