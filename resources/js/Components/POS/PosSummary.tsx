import Button from "@/Components/UI/Button";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";
import { IconReceipt } from "@tabler/icons-react";

export default function PosSummary({
    checkout,
    pricing,
    carts,
    selectedCustomer,
    isLoadingPricing,
}) {
    const { t } = useTranslation();
    return (
        <>
            <div className="pos-summary flex-shrink-0 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3">
                <div className="flex justify-between items-center mb-2 text-sm">
                    <span className="text-slate-500">{t("transactions.subtotalBase")}</span>
                    <span className="font-medium">
                        {formatCurrency(pricing.baseSubtotal)}
                    </span>
                </div>
                {pricing.promoDiscount > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.autoPromo")}</span>
                        <span className="text-success-600">
                            -{formatCurrency(pricing.promoDiscount)}
                        </span>
                    </div>
                )}
                {(pricing.activePricingPreview?.applied_groups || []).length > 0 && (
                    <div className="mb-3 rounded-xl border border-slate-200 bg-white/70 p-2 dark:border-slate-700 dark:bg-slate-900/60">
                        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("transactions.activePromoGroups")}</div>
                        <div className="space-y-1.5">
                            {(pricing.activePricingPreview?.applied_groups || []).map(
                                (group) => (
                                    <div
                                        key={group.key}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="truncate pr-3 text-slate-600 dark:text-slate-300">
                                            {group.label}
                                        </span>
                                        <span className="font-medium text-success-600">
                                            -{formatCurrency(group.discount_total)}
                                        </span>
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                )}
                {pricing.voucherDiscount > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.voucher")}</span>
                        <span className="text-primary-600">
                            -{formatCurrency(pricing.voucherDiscount)}
                        </span>
                    </div>
                )}
                {pricing.loyaltyDiscount > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.redeemPointsLabel")}</span>
                        <span className="text-primary-600">
                            -{formatCurrency(pricing.loyaltyDiscount)}
                        </span>
                    </div>
                )}
                {pricing.discount > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.manualDiscountLabel")}</span>
                        <span className="text-danger-500">
                            -{formatCurrency(pricing.discount)}
                        </span>
                    </div>
                )}
                {pricing.shipping > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.shipping")}</span>
                        <span className="font-medium">
                            +{formatCurrency(pricing.shipping)}
                        </span>
                    </div>
                )}
                {pricing.taxTotal > 0 && (
                    <div className="flex justify-between items-center mb-2 text-sm">
                        <span className="text-slate-500">{t("transactions.taxLabel")}</span>
                        <span className="font-medium">
                            +{formatCurrency(pricing.taxTotal)}
                        </span>
                    </div>
                )}
                <div className="flex justify-between items-center mb-3">
                    <span className="font-semibold text-slate-800 dark:text-white">
                        {t("transactions.total")}
                    </span>
                    <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(pricing.payable)}
                    </span>
                </div>

                {checkout.paymentMethod === "cash" &&
                    !checkout.payLater &&
                    checkout.cash >= pricing.payable &&
                    pricing.payable > 0 && (
                        <div className="flex justify-between items-center mb-3 p-2 rounded-lg bg-success-50 dark:bg-success-950/30">
                            <span className="text-sm text-success-700 dark:text-success-400">{t("transactions.changeLabel")}</span>
                            <span className="font-bold text-success-600">
                                {formatCurrency(checkout.cash - pricing.payable)}
                            </span>
                        </div>
                    )}

                <Button
                    type="button"
                    onClick={checkout.handleSubmitTransaction}
                    disabled={
                        !carts.length ||
                        !selectedCustomer ||
                        (!checkout.payLater &&
                            checkout.paymentMethod === "cash" &&
                            checkout.cash < pricing.payable) ||
                        isLoadingPricing ||
                        checkout.isSubmitting
                    }
                    className={`pos-checkout-button w-full !h-12 !rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                        carts.length &&
                        selectedCustomer &&
                        (checkout.paymentMethod !== "cash" || checkout.cash >= pricing.payable)
                            && !isLoadingPricing
                            ? "!bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white shadow-lg shadow-primary-500/30"
                            : "!bg-slate-200 dark:!bg-slate-800 !text-slate-400 cursor-not-allowed"
                    }`}
                >
                    {checkout.isSubmitting || isLoadingPricing ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <>
                            <IconReceipt size={18} />
                            <span>
                                {!carts.length
                                    ? t("transactions.emptyCart")
                                    : !selectedCustomer
                                    ? t("transactions.selectCustomer")
                                    : checkout.paymentMethod === "cash" &&
                                      checkout.cash < pricing.payable
                                    ? t("transactions.shortfall", { amount: formatCurrency(pricing.payable - checkout.cash) })
                                    : isLoadingPricing
                                    ? t("transactions.calculatingPromo")
                                    : t("transactions.completeTransaction")}
                            </span>
                        </>
                    )}
                </Button>
            </div>

            {checkout.selectedDineTable && (
                <div className="border-t border-slate-200 dark:border-slate-800 flex-shrink-0 p-3">
                    <Button
                        type="button"
                        onClick={checkout.handleSendToTable}
                        disabled={!carts.length || !checkout.selectedDineBillId || checkout.isSubmitting}
                        className={`pos-checkout-button w-full !h-12 !rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                            carts.length && checkout.selectedDineBillId && !checkout.isSubmitting
                                ? "!bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30"
                                : "!bg-slate-200 dark:!bg-slate-800 !text-slate-400 cursor-not-allowed"
                        }`}
                    >
                        {checkout.isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <IconReceipt size={18} />
                                <span>{t("transactions.sendToTable")}</span>
                            </>
                        )}
                    </Button>
                </div>
            )}
        </>
    );
}