import { useMemo } from "react";
import { IconReceipt } from "@tabler/icons-react";
import {
    formatCurrency,
    formatDate,
    formatNumber,
    formatTime,
} from "@/Utils/format";
import { useTranslation } from "react-i18next";

function SimpleBarcode({ value }) {
    
    const bars = useMemo(() => {
        const data = value || "";
        return data.split("").map((char, idx) => {
            const weight = (char.charCodeAt(0) + idx * 17) % 5;
            return 2 + weight;
        });
    }, [value]);
    const totalWidth = bars.reduce((acc, w) => acc + w, 0);
    const targetWidth = 180;
    const scale = totalWidth ? Math.min(2.2, targetWidth / totalWidth) : 1;

    return (
        <div className="flex items-end gap-[2px] mt-4">
            {bars.map((w, i) => (
                <span
                    key={i}
                    style={{ width: `${w * scale}px` }}
                    className="h-10 sm:h-14 bg-slate-800 dark:bg-slate-100 block"
                />
            ))}
        </div>
    );
}

export default function PrintInvoiceView({
    transaction,
    store,
    items,
    baseSubtotal,
    promoDiscountTotal,
    paymentStatusColor,
    paymentStatusLabel,
    paymentMethodLabel,
    paymentMethodKey,
    tenderLabels,
}) {
    const { t } = useTranslation();
    const orderTypeLabel = (value: string) => {
        if (value === "in_store") return t("receipt.orderType.inStore");
        if (value === "takeaway") return t("receipt.orderType.takeaway");
        if (value === "delivery") return t("receipt.orderType.delivery");
        return value;
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl print:shadow-none print:border-slate-300">
            <div className="bg-gradient-to-r from-primary-500 to-primary-700 px-4 sm:px-6 py-5 sm:py-6 text-white print:bg-slate-100 print:text-slate-900">
                <div className="flex flex-col items-center text-center gap-4 sm:gap-5 sm:grid sm:grid-cols-[1.4fr,1fr] sm:text-left sm:items-start">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2 sm:gap-3 min-w-0">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center p-1 flex-shrink-0">
                            {store.logo ? (
                                <img
                                    src={store.logo}
                                    alt={store.name}
                                    className="max-w-full max-h-full object-contain"
                                />
                            ) : (
                                <span className="text-lg font-bold text-white print:text-slate-800">
                                    {store.name.charAt(0)}
                                </span>
                            )}
                        </div>
                        <div className="text-white print:text-slate-800 space-y-1 min-w-0 text-center sm:text-left">
                            <p className="text-base sm:text-lg font-bold leading-tight">
                                {store.name}
                            </p>
                            {store.address && (
                                <p className="text-[11px] sm:text-xs opacity-90 leading-snug break-words">
                                    {store.address}
                                </p>
                            )}
                            {(store.phone ||
                                store.email ||
                                store.website) && (
                                <p className="text-[11px] sm:text-xs opacity-90 space-x-2 leading-snug flex flex-wrap justify-center sm:justify-start gap-x-2 gap-y-1">
                                    {store.phone && (
                                        <span>
                                            {t("receipt.phonePrefix")} {store.phone}
                                        </span>
                                    )}
                                    {store.email && (
                                        <span>
                                            Email: {store.email}
                                        </span>
                                    )}
                                    {store.website && (
                                        <span>{store.website}</span>
                                    )}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="text-center sm:text-right">
                        <div className="inline-flex flex-col items-center sm:items-end bg-white/5 print:bg-transparent rounded-xl px-3 py-2 sm:px-4 sm:py-3 min-w-[180px] sm:min-w-[200px]">
                            <div className="flex items-center gap-2 mb-1 justify-center sm:justify-end">
                                <IconReceipt size={20} className="sm:w-6 sm:h-6" />
                                <span className="text-xs sm:text-sm font-medium opacity-90 print:opacity-100">{t("receipt.invoice")}</span>
                            </div>
                            <p className="text-lg sm:text-2xl font-bold leading-tight">
                                {transaction.invoice}
                            </p>
                            <p className="text-xs sm:text-sm opacity-80 print:opacity-100 mt-1">
                                {`${formatDate(transaction.created_at)}, ${formatTime(transaction.created_at)}`}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 sm:gap-6 px-4 sm:px-6 py-4 sm:py-6 border-b border-slate-100 dark:border-slate-800">
                <div className="bg-slate-50/60 dark:bg-slate-800/40 rounded-xl p-3 sm:p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">{t("common.labels.customerSingular")}</p>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                        {transaction.customer?.name ?? t("common.labels.generalCustomer")}
                    </p>
                    {transaction.customer?.address && (
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {transaction.customer.address}
                        </p>
                    )}
                    {transaction.customer?.phone && (
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {transaction.customer.phone}
                        </p>
                    )}
                </div>
                <div className="bg-slate-50/60 dark:bg-slate-800/40 rounded-xl p-3 sm:p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">{t("common.labels.cashier")}</p>
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-base font-semibold text-slate-900 dark:text-white">
                            {transaction.cashier?.name ?? "-"}
                        </p>
                        <div className="flex flex-wrap gap-2 justify-end">
                            <span
                                className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${paymentStatusColor}`}
                            >
                                {paymentStatusLabel}
                            </span>
                            <span className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {paymentMethodLabel}
                            </span>
                            {transaction.tenders?.length > 0 && (
                                <span className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {t("receipt.tenderCount", { count: transaction.tenders.length })}
                                </span>
                            )}
                            {transaction.order_type && (
                                <span className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {orderTypeLabel(transaction.order_type)}
                                </span>
                            )}
                            {transaction.payment_method ===
                                "pay_later" &&
                                transaction.receivable && (
                                    <span className="inline-flex items-center px-3 py-1 text-xs font-semibold rounded-full bg-warning-100 dark:bg-warning-900/30 text-warning-700 dark:text-warning-400">
                                        {t("receipt.dueDatePrefix")}{" "}
                                        {transaction.receivable
                                            ?.due_date || "-"}
                                    </span>
                                )}
                        </div>
                    </div>
                </div>
            </div>

            {paymentMethodKey === "bank_transfer" &&
                transaction.bank_account && (
                    <div className="mx-6 mb-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">{t("receipt.transferToAccount")}</p>
                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                            {transaction.bank_account.bank_name}
                        </p>
                        <p className="text-base font-semibold text-primary-600 dark:text-primary-400">
                            {
                                transaction.bank_account
                                    .account_number
                            }
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            a.n.{" "}
                            {
                                transaction.bank_account
                                    .account_name
                            }
                        </p>
                    </div>
                )}

            <div className="px-4 sm:px-6 py-6">
                <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-[620px] text-sm">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800">
                                <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    {t("products.title")}
                                </th>
                                <th className="pb-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t("common.labels.price")}</th>
                                <th className="pb-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t("common.labels.quantity")}</th>
                                <th className="pb-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t("common.labels.subtotal")}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {items.map((item, index) => {
                                const quantity =
                                    Number(item.qty) || 1;
                                const subtotal =
                                    Number(item.price) || 0;
                                const unitPrice =
                                    Number(
                                        item.unit_price || 0
                                    ) || subtotal / quantity;
                                const baseUnitPrice =
                                    Number(
                                        item.base_unit_price || 0
                                    ) || unitPrice;
                                const hasPromo =
                                    Number(
                                        item.discount_total || 0
                                    ) > 0 &&
                                    baseUnitPrice > unitPrice;

                                return (
                                    <tr
                                        key={item.id ?? index}
                                        className={
                                            index % 2 === 0
                                                ? "bg-slate-50/60 dark:bg-slate-800/30"
                                                : ""
                                        }
                                    >
                                        <td className="py-3">
                                            <p className="font-medium text-slate-900 dark:text-white">
                                                {
                                                    item.product
                                                        ?.title
                                                }
                                            </p>
                                            {hasPromo && (
                                                <p className="text-xs font-medium text-danger-500 dark:text-danger-400">
                                                    {item.pricing_group_label ||
                                                        item.pricing_rule_name ||
                                                        "Promo aktif"}
                                                </p>
                                            )}
                                            {(item.modifiers || []).map((modifier, index) => (
                                                <p
                                                    key={`${modifier.name}-${index}`}
                                                    className="text-xs text-slate-500"
                                                >
                                                    + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                                                    {modifier.name}
                                                    {Number(modifier.price_delta) !== 0
                                                        ? ` (${Number(modifier.price_delta) > 0 ? "+" : "-"}Rp${formatNumber(Math.abs(Number(modifier.price_delta)))})`
                                                        : ""}
                                                </p>
                                            ))}

                                            {item.note && (
                                                <p className="text-xs italic text-slate-500">
                                                    {t("common.labels.noteColon")} {item.note}
                                                </p>
                                            )}
                                            {item.product
                                                ?.barcode && (
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {
                                                        item.product
                                                            .barcode
                                                    }
                                                </p>
                                            )}
                                        </td>
                                        <td className="py-3 text-right text-slate-600 dark:text-slate-400">
                                            <div>
                                                {hasPromo && (
                                                    <p className="text-xs text-slate-400 line-through">
                                                        {formatCurrency(
                                                            baseUnitPrice
                                                        )}
                                                    </p>
                                                )}
                                                <p>
                                                    {formatCurrency(
                                                        unitPrice
                                                    )}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="py-3 text-center text-slate-600 dark:text-slate-400">
                                            {quantity}
                                        </td>
                                        <td className="py-3 text-right font-semibold text-slate-900 dark:text-white">
                                            {formatCurrency(
                                                subtotal
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-6">
                <div className="max-w-xs ml-auto space-y-2 text-sm">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{t("common.labels.subtotal")}</span>
                        <span>{formatCurrency(baseSubtotal)}</span>
                    </div>
                    {promoDiscountTotal > 0 && (
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                            <span>{t("transactions.autoPromo")}</span>
                            <span>
                                -{" "}
                                {formatCurrency(
                                    promoDiscountTotal
                                )}
                            </span>
                        </div>
                    )}
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>{t("transactions.manualDiscountLabel")}</span>
                        <span>
                            -{" "}
                            {formatCurrency(transaction.discount)}
                        </span>
                    </div>
                    {transaction.shipping_cost > 0 && (
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                            <span>{t("receipt.shippingCost")}</span>
                            <span>
                                +{" "}
                                {formatCurrency(
                                    transaction.shipping_cost
                                )}
                            </span>
                        </div>
                    )}
                    {transaction.tax_total > 0 && (
                        <div className="flex justify-between text-slate-600 dark:text-slate-400">
                            <span>PPN {transaction.tax_rate ? Number(transaction.tax_rate).toFixed(0) : "11"}%</span>
                            <span>
                                +{" "}
                                {formatCurrency(transaction.tax_total)}
                            </span>
                        </div>
                    )}
                    <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                        <span>{t("common.labels.total")}</span>
                        <span>
                            {formatCurrency(
                                transaction.grand_total
                            )}
                        </span>
                    </div>
                    {paymentMethodKey === "cash" && (
                        <>
                            <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-2">
                                <span>{t("transactions.paymentMethods.cash")}</span>
                                <span>
                                    {formatCurrency(
                                        transaction.cash
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between text-success-600 dark:text-success-400 font-medium">
                                <span>{t("receipt.change")}</span>
                                <span>
                                    {formatCurrency(
                                        transaction.change
                                    )}
                                </span>
                            </div>
                        </>
                    )}
                    {transaction.tenders?.length > 0 && (
                        <div className="mt-3 space-y-1 border-t border-slate-200 pt-3 dark:border-slate-700">
                            {transaction.tenders.map((tender) => (
                                <div key={tender.id} className="flex justify-between text-slate-600 dark:text-slate-400">
                                    <span>{tenderLabels[tender.method] ?? tender.method}</span>
                                    <span>{formatCurrency(tender.amount)}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t("common.labels.invoiceColon")} {transaction.invoice}
                </p>
                <SimpleBarcode value={transaction.invoice} />
                <div className="text-center mt-4">
                    <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest">{t("receipt.thanksShopping")}</p>
                </div>
            </div>
        </div>
    );
}