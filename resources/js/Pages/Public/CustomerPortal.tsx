import { Head } from "@inertiajs/react";
import PublicLayout from "@/Layouts/PublicLayout";
import Badge from "@/Components/UI/Badge";
import { formatCurrency, formatDate, formatDateTime } from "@/Utils/format";
import { orderType as orderTypeMeta, paymentStatus, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

const VOUCHER_STATUS_TONE = {
    active: "success",
    used: "slate",
    expired: "danger",
    scheduled: "warning",
    inactive: "slate",
};

function voucherDiscountText(voucher, format) {
    if (voucher.discount_type === "percentage") {
        return `${voucher.discount_value}%`;
    }
    return format(voucher.discount_value);
}

export default function CustomerPortal({ customer, vouchers = [], pointHistories = [], orders = [] }) {
    const { t } = useTranslation();
    const isMember = !!customer.is_loyalty_member;

    return (
        <>
            <Head title={t("customerPortal.pageTitle")} />
            <div className="min-h-screen bg-slate-50 py-8 px-4">
                <div className="max-w-2xl mx-auto space-y-5">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-700 rounded-2xl px-6 py-6 text-white text-center shadow-sm">
                        <p className="text-xs uppercase tracking-widest opacity-80">{t("customerPortal.brand")}</p>
                        <p className="text-2xl font-bold mt-1">{customer.name}</p>
                        {customer.member_code && (
                            <p className="text-sm opacity-90 mt-1">
                                {t("customerPortal.memberCode")}: <span className="font-semibold">{customer.member_code}</span>
                            </p>
                        )}
                        <div className="mt-3 flex items-center justify-center gap-2">
                            {isMember ? (
                                <>
                                    <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                                        {customer.loyalty_tier || t("customerPortal.tierFallback")}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                                        {t("customerPortal.pointsValue", { points: customer.loyalty_points })}
                                    </span>
                                </>
                            ) : (
                                <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                                    {t("customerPortal.guest")}
                                </span>
                            )}
                        </div>
                    </div>

                    {isMember && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-white rounded-xl border border-slate-200 p-4">
                                <p className="text-xs uppercase tracking-wide text-slate-400">{t("customerPortal.statPoints")}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900">{customer.loyalty_points}</p>
                            </div>
                            <div className="bg-white rounded-xl border border-slate-200 p-4">
                                <p className="text-xs uppercase tracking-wide text-slate-400">{t("customerPortal.statSpent")}</p>
                                <p className="mt-1 text-sm font-bold text-slate-900">{formatCurrency(customer.loyalty_total_spent)}</p>
                            </div>
                            <div className="bg-white rounded-xl border border-slate-200 p-4">
                                <p className="text-xs uppercase tracking-wide text-slate-400">{t("customerPortal.statTransactions")}</p>
                                <p className="mt-1 text-xl font-bold text-slate-900">{customer.loyalty_transaction_count}</p>
                            </div>
                            <div className="bg-white rounded-xl border border-slate-200 p-4">
                                <p className="text-xs uppercase tracking-wide text-slate-400">{t("customerPortal.statMemberSince")}</p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                    {customer.loyalty_member_since ? formatDate(customer.loyalty_member_since) : "-"}
                                </p>
                            </div>
                        </div>
                    )}

                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100">
                            <h2 className="font-semibold text-slate-900">{t("customerPortal.vouchers")}</h2>
                        </div>
                        {vouchers.length === 0 ? (
                            <p className="px-5 py-6 text-sm text-slate-400 text-center">{t("customerPortal.noVouchers")}</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {vouchers.map((voucher) => (
                                    <div key={voucher.id} className="px-5 py-4 flex items-start justify-between gap-4">
                                        <div>
                                            <p className="font-semibold text-slate-800">{voucher.name}</p>
                                            <p className="text-sm text-slate-500">
                                                <span className="font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5 mr-1">{voucher.code}</span>
                                                {t("customerPortal.discountValue", { value: voucherDiscountText(voucher, formatCurrency) })}
                                                {voucher.minimum_order > 0 && (
                                                    <span> · {t("customerPortal.minOrder", { amount: formatCurrency(voucher.minimum_order) })}</span>
                                                )}
                                            </p>
                                            {voucher.expires_at && (
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {t("customerPortal.expiresAt", { date: formatDate(voucher.expires_at) })}
                                                </p>
                                            )}
                                        </div>
                                        <Badge tone={VOUCHER_STATUS_TONE[voucher.status] || "slate"}>
                                            {t(`customerPortal.voucherStatus.${voucher.status || "active"}`)}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {isMember && (
                        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-slate-100">
                                <h2 className="font-semibold text-slate-900">{t("customerPortal.pointsHistory")}</h2>
                            </div>
                            {pointHistories.length === 0 ? (
                                <p className="px-5 py-6 text-sm text-slate-400 text-center">{t("customerPortal.noPointsHistory")}</p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {pointHistories.map((history) => (
                                        <div key={history.id} className="px-5 py-3 flex items-center justify-between gap-4">
                                            <div>
                                                <p className="text-sm text-slate-700">
                                                    {history.notes || history.reference || t("customerPortal.pointsHistory")}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {history.created_at ? formatDateTime(history.created_at) : "-"}
                                                </p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className={`text-sm font-bold ${history.points_delta >= 0 ? "text-success-600" : "text-danger-600"}`}>
                                                    {history.points_delta >= 0 ? "+" : ""}{history.points_delta}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {t("customerPortal.balanceAfter", { points: history.balance_after })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100">
                            <h2 className="font-semibold text-slate-900">{t("customerPortal.orders")}</h2>
                        </div>
                        {orders.length === 0 ? (
                            <p className="px-5 py-6 text-sm text-slate-400 text-center">{t("customerPortal.noOrders")}</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {orders.map((order) => {
                                    const payment = statusMeta(paymentStatus, order.payment_status, t);
                                    const type = order.order_type ? statusMeta(orderTypeMeta, order.order_type, t) : null;
                                    const hasInvoiceLink = !!order.access_token;
                                    const OrderRow = hasInvoiceLink ? "a" : "div";
                                    const linkProps = hasInvoiceLink
                                        ? { href: route("portal.transaction", [order.invoice, { token: order.access_token }]) }
                                        : {};
                                    return (
                                        <OrderRow
                                            key={order.invoice}
                                            {...linkProps}
                                            className={`px-5 py-4 flex items-center justify-between gap-4${
                                                hasInvoiceLink ? " hover:bg-slate-50 transition-colors" : ""
                                            }`}
                                        >
                                            <div>
                                                <p className="font-semibold text-slate-800">{order.invoice}</p>
                                                <p className="text-xs text-slate-400">
                                                    {order.created_at ? formatDateTime(order.created_at) : "-"}
                                                </p>
                                                {type && (
                                                    <span className="mt-1 inline-block text-[11px] text-slate-500">{type.label}</span>
                                                )}
                                            </div>
                                            <div className="text-right shrink-0 space-y-1">
                                                <p className="font-bold text-slate-900">{formatCurrency(order.grand_total)}</p>
                                                <Badge tone={payment.tone}>{payment.label}</Badge>
                                            </div>
                                        </OrderRow>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <p className="text-center text-xs text-slate-400 pb-4">{t("customerPortal.footer")}</p>
                </div>
            </div>
        </>
    );
}

CustomerPortal.layout = (page) => <PublicLayout children={page} />;
