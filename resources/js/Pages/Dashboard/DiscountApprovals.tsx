import { useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import { IconCheck, IconX, IconEye } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function DiscountApprovals({ pendingTransactions }) {
    const { t } = useTranslation();
    const [pendingAction, setPendingAction] = useState(null);

    const requestConfirmation = (action, tx) => setPendingAction({ action, tx });

    const confirm = () => {
        if (!pendingAction) return;
        const { action, tx } = pendingAction;
        router.post(route(`discount-approvals.${action}`, tx.id), {}, {
            onSuccess: () => toast.success(action === "approve" ? t("discountApprovals.approved") : t("discountApprovals.rejected")),
            onError: () => toast.error(t("common.labels.error")),
            onFinish: () => setPendingAction(null),
        });
    };

    return (
        <>
            <Head title={t("discountApprovals.pageTitle")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("discountApprovals.pageTitle")}
                    description={t("discountApprovals.pendingCount", { count: pendingTransactions.length })}
                />

                {pendingTransactions.length > 0 ? (
                    <div className="space-y-4">
                        {pendingTransactions.map((tx) => (
                            <div key={tx.id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-semibold text-slate-800 dark:text-white">{tx.invoice}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.labels.cashierColon")} {tx.cashier}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{t("customers.customerColon")} {tx.customer}</p>
                                    </div>
                                    <Link href={route("transactions.print", tx.invoice)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                                        <IconEye size={18} />
                                    </Link>
                                </div>
                                <div className="mt-3 flex items-center gap-4 text-sm">
                                    <span className="text-slate-500">{t("discountApprovals.discountLabel")}<strong className="text-danger-500">{formatCurrency(tx.discount)}</strong></span>
                                    <span className="text-slate-500">{t("discountApprovals.totalLabel")}<strong>{formatCurrency(tx.grand_total)}</strong></span>
                                </div>
                                <div className="mt-4 flex gap-3">
                                    <Button
                                        onClick={() => requestConfirmation("approve", tx)}
                                        className="bg-success-500 hover:bg-success-600"
                                    >
                                        <IconCheck size={18} />{t("discountApprovals.approve")}</Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => requestConfirmation("deny", tx)}
                                        className="border-danger-200 text-danger-600 hover:bg-danger-50 dark:border-danger-800 dark:text-danger-400"
                                    >
                                        <IconX size={18} />{t("dineIn.reject")}</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
                        <IconCheck size={48} className="mx-auto text-success-400 mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">{t("discountApprovals.allVerified")}</p>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={confirm}
                title={pendingAction?.action === "approve" ? t("discountApprovals.approveTitle") : t("discountApprovals.rejectTitle")}
                description={
                    pendingAction
                        ? t(
                              pendingAction.action === "approve"
                                  ? "discountApprovals.approveConfirm"
                                  : "discountApprovals.rejectConfirm",
                              { invoice: pendingAction.tx.invoice }
                          )
                        : ""
                }
                confirmLabel={pendingAction?.action === "approve" ? t("discountApprovals.approve") : t("discountApprovals.reject")}
                variant={pendingAction?.action === "approve" ? "primary" : "danger"}
            />
        </>
    );
}

DiscountApprovals.layout = (page) => <DashboardLayout children={page} />;
