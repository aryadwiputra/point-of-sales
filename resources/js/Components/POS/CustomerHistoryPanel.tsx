import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
    IconHistory,
    IconCoin,
    IconCalendar,
    IconShoppingBag,
    IconX,
    IconLoader2,
    IconReceipt,
    IconGift,
    IconCrown,
} from "@tabler/icons-react";
import { IconButton } from "@/Components/UI/Button";
import Modal from "@/Components/UI/Modal";
import { formatCurrency, formatDateTime } from "@/Utils/format";

/**
 * CustomerHistoryPanel - Shows customer purchase history
 * Can be used as a modal or inline panel
 */
export default function CustomerHistoryPanel({
    customerId,
    customerName,
    onClose,
}: { customerId: number; customerName: string; onClose?: () => void }) {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!customerId) return;

        const fetchHistory = async () => {
            setLoading(true);
            setError(null);

            try {
                const response = await fetch(
                    route("customers.history", customerId),
                    {
                        headers: {
                            Accept: "application/json",
                            "X-Requested-With": "XMLHttpRequest",
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const result = await response.json();

                if (result.success) {
                    setData(result);
                } else {
                    setError(result.message || t("common.messages.loadFailed"));
                }
            } catch (err) {
                console.error("Customer history error:", err);
                setError(t("transactions.customerHistoryError"));
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [customerId, t]);

    if (loading) {
        return (
            <div className="p-6 flex items-center justify-center">
                <IconLoader2
                    size={24}
                    className="animate-spin text-primary-500"
                />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6 text-center">
                <p className="text-sm text-danger-500">{error}</p>
            </div>
        );
    }

    if (!data) return null;

    const {
        stats,
        recent_transactions,
        frequent_products,
        loyalty,
        loyalty_history,
        eligible_vouchers,
    } = data;

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white">
                    <IconHistory size={18} />
                    <span className="font-semibold text-sm">
                        {t("transactions.customerHistory")}
                    </span>
                </div>
                {onClose && (
                    <IconButton
                        label={t("transactions.closeHistory")}
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="text-white/80 hover:bg-white/10 hover:text-white"
                    >
                        <IconX size={18} />
                    </IconButton>
                )}
            </div>

            {/* Customer Name */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                    {customerName}
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-px bg-slate-100 dark:bg-slate-800 sm:grid-cols-4">
                <div className="bg-white dark:bg-slate-900 p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                        <IconReceipt size={16} className="text-primary-500" />
                    </div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                        {stats.total_transactions}
                    </p>
                    <p className="text-xs text-slate-500">{t("common.labels.transactions")}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                        <IconCoin size={16} className="text-success-500" />
                    </div>
                    <p className="text-sm font-bold text-success-600 dark:text-success-400">
                        {formatCurrency(stats.total_spent)}
                    </p>
                    <p className="text-xs text-slate-500">{t("transactions.totalSpending")}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                        <IconCalendar size={16} className="text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {stats.last_visit || "-"}
                    </p>
                    <p className="text-xs text-slate-500">{t("transactions.lastVisit")}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                        <IconCrown size={16} className="text-warning-500" />
                    </div>
                    <p className="text-sm font-medium uppercase text-slate-700 dark:text-slate-300">
                        {loyalty?.is_member ? loyalty.tier : "non-member"}
                    </p>
                    <p className="text-xs text-slate-500">{t("transactions.tier")}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                        <IconGift size={16} className="text-primary-500" />
                    </div>
                    <p className="text-sm font-bold text-primary-600 dark:text-primary-300">
                        {loyalty?.points || 0}
                    </p>
                    <p className="text-xs text-slate-500">{t("transactions.points")}</p>
                </div>
            </div>

            {eligible_vouchers && eligible_vouchers.length > 0 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
                        <IconGift size={12} />{t("transactions.activeVoucher")}</p>
                    <div className="space-y-2">
                        {eligible_vouchers.map((voucher) => (
                            <div
                                key={voucher.id}
                                className="rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2"
                            >
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                    {voucher.code} - {voucher.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Min belanja {formatCurrency(voucher.minimum_order)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Frequent Products */}
            {frequent_products && frequent_products.length > 0 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
                        <IconShoppingBag size={12} />{t("transactions.favoriteProducts")}</p>
                    <div className="flex flex-wrap gap-2">
                        {frequent_products.map((product) => (
                            <span
                                key={product.id}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary-50 dark:bg-primary-950/50 text-xs font-medium text-primary-700 dark:text-primary-300"
                            >
                                {product.title}
                                <span className="text-primary-500">
                                    ×{product.total_qty}
                                </span>
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Transactions */}
            {recent_transactions && recent_transactions.length > 0 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">{t("transactions.lastTransactions")}</p>
                    <div className="space-y-2 max-h-[150px] overflow-y-auto">
                        {recent_transactions.map((tx) => (
                            <div
                                key={tx.id}
                                className="flex items-center justify-between py-1.5 border-b border-slate-50 dark:border-slate-800/50 last:border-0"
                            >
                                <div>
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                        {tx.invoice}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {tx.date}
                                    </p>
                                </div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {formatCurrency(tx.total)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {loyalty_history && loyalty_history.length > 0 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">{t("transactions.loyaltyActivity")}</p>
                    <div className="space-y-2 max-h-[150px] overflow-y-auto">
                        {loyalty_history.map((entry) => (
                            <div
                                key={entry.id}
                                className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2"
                            >
                                <div>
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                        {entry.reference || entry.type}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        {formatDateTime(entry.created_at, {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        })}
                                    </p>
                                </div>
                                <p
                                    className={`text-xs font-bold ${
                                        entry.points_delta >= 0
                                            ? "text-success-600 dark:text-success-400"
                                            : "text-danger-500"
                                    }`}
                                >
                                    {entry.points_delta >= 0 ? "+" : ""}
                                    {entry.points_delta} poin
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {stats.total_transactions === 0 && (
                <div className="px-4 py-6 text-center">
                    <IconHistory
                        size={32}
                        className="mx-auto text-slate-300 mb-2"
                    />
                    <p className="text-sm text-slate-500">{t("dashboard.noTransactions")}</p>
                </div>
            )}
        </div>
    );
}

/**
 * CustomerHistoryButton - Small button to trigger history panel
 */
export function CustomerHistoryButton({
    customerId,
    customerName,
    className = "",
}) {
    const { t } = useTranslation();
    const [showHistory, setShowHistory] = useState(false);

    if (!customerId) return null;

    return (
        <>
            <IconButton
                label={t("transactions.viewHistory")}
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(true)}
                className={`text-slate-500 hover:text-primary-500 ${className}`}
            >
                <IconHistory size={16} />
            </IconButton>

            <Modal
                open={showHistory}
                onClose={() => setShowHistory(false)}
                title={t("transactions.customerHistory")}
                size="sm"
            >
                <CustomerHistoryPanel
                    customerId={customerId}
                    customerName={customerName}
                />
            </Modal>
        </>
    );
}
