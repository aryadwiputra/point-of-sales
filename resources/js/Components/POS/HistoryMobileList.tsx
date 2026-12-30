import { Link } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import Button from "@/Components/UI/Button";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { IconCheck } from "@tabler/icons-react";

export default function HistoryMobileList({
    rows,
    currentPage,
    perPage,
    canCreateSalesReturn,
    canConfirmPayment,
    canCreateCrmCampaign,
    onConfirmPayment,
}) {
    const { t } = useTranslation();
    return (
        <div className="sm:hidden flex flex-col gap-3 px-1">
            {rows.map((transaction, index) => (
                <div
                    key={transaction.id}
                    className="p-4 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm"
                >
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                No {index + 1 + (currentPage - 1) * perPage}
                            </p>
                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                {transaction.invoice}
                                {transaction.source && transaction.source !== "pos" && (
                                    <span className="ml-1.5 rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-medium text-primary-700 dark:bg-primary-950/30 dark:text-primary-300">
                                        {transaction.source === "dine_in"
                                            ? t("transactions.sourceDineIn")
                                            : t("transactions.sourceApi")}
                                    </span>
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formatDateTime(transaction.created_at, {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                })}
                            </p>
                        </div>
                        <div className="text-right space-y-2">
                            <div className="flex flex-wrap gap-2 justify-end">
                                {transaction.payment_method ===
                                    "pay_later" &&
                                transaction.payment_status !==
                                    "paid" ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-warning-100 dark:bg-warning-900/30 text-warning-700 dark:text-warning-400 rounded-full">
                                        {t("transactions.receivable")}
                                    </span>
                                ) : transaction.payment_status ===
                                  "paid" ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-success-100 dark:bg-success-900/30 text-success-700 dark:text-success-400 rounded-full">
                                        <IconCheck size={12} />
                                        {t("transactions.paidStatus")}
                                    </span>
                                ) : transaction.payment_status ===
                                      "pending" &&
                                  canConfirmPayment ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            onConfirmPayment(
                                                transaction
                                            )
                                        }
                                        className="h-auto gap-1 rounded-full bg-warning-100 px-2 py-1 text-xs text-warning-700 hover:bg-warning-200 dark:bg-warning-900/30 dark:text-warning-400"
                                    >
                                        {t("transactions.paymentStatus.pending")}
                                    </Button>
                                ) : (
                                    <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-danger-100 dark:bg-danger-900/30 text-danger-700 dark:text-danger-400 rounded-full">
                                        {transaction.payment_status ??
                                            "-"}
                                    </span>
                                )}
                            </div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(
                                    transaction.grand_total ?? 0
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t("common.labels.cashier")}
                            </p>
                            <p className="font-medium">
                                {transaction.cashier?.name ??
                                    "-"}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t("customers.title")}
                            </p>
                            <p className="font-medium">
                                {transaction.customer?.name ??
                                    t("transactions.umum")}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t("common.labels.item")}
                            </p>
                            <p className="font-medium">
                                {transaction.total_items ?? 0}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t("transactions.paymentLabel")}
                            </p>
                            <p className="font-medium capitalize">
                                {transaction.payment_method?.replace("_", " ") ??
                                    "-"}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        {canCreateSalesReturn ? (
                            transaction.can_create_sales_return ? (
                            <Link
                                href={route(
                                    "sales-returns.create",
                                    transaction.id
                                )}
                                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-warning-50 text-warning-700 hover:bg-warning-100 dark:bg-warning-950/30 dark:text-warning-300"
                            >
                                {t("transactions.returnLabel")}
                            </Link>
                            ) : (
                            <div className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                {t("transactions.returnCompleted")}
                            </div>
                            )
                        ) : null}
                        <Link
                            href={route(
                                "transactions.print",
                                transaction.invoice
                            )}
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-300 dark:hover:bg-primary-900/50"
                        >
                            {t("transactions.detail")}
                        </Link>
                        <a
                            href={route(
                                "transactions.public",
                                [transaction.invoice, { token: transaction.access_token }]
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                            {t("common.labels.invoice")}
                        </a>
                        {canCreateCrmCampaign && (
                            <Link
                                href={route(
                                    "transactions.share-campaign",
                                    transaction.id
                                )}
                                method="post"
                                as="button"
                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-300 dark:hover:bg-primary-900/50"
                            >
                                {t("receivables.campaignWA")}
                            </Link>
                        )}
                        <a
                            href={route(
                                "pdf.transactions.shipping",
                                transaction.invoice
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-success-50 text-success-700 hover:bg-success-100 dark:bg-success-900/30 dark:text-success-300 dark:hover:bg-success-900/50"
                        >{t("transactions.resi")}</a>
                    </div>
                </div>
            ))}
        </div>
    );
}