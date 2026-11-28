export const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    });

export const roundUpToNearest = (value, step) => Math.ceil(value / step) * step;

export function summarizePricing(preview, fallbackSubtotal = 0) {
    const summary = preview?.summary ?? {};

    return {
        baseSubtotal: Number(summary.base_subtotal ?? fallbackSubtotal ?? 0),
        promoDiscount: Number(summary.promo_discount_total ?? 0),
        voucherDiscount: Number(summary.voucher_discount_total ?? 0),
        loyaltyDiscount: Number(summary.loyalty_discount_total ?? 0),
        taxTotal: Number(summary.tax_total ?? 0),
        subtotal: Number(summary.subtotal_after_promo ?? 0),
        payable: Number(summary.grand_total ?? 0),
    };
}

export function quickCashAmounts(payable) {
    if (payable <= 0) return [];

    return [
        ...new Set([
            payable,
            roundUpToNearest(payable, 10000),
            roundUpToNearest(payable, 50000),
            roundUpToNearest(payable, 100000),
        ]),
    ]
        .filter((amount) => amount >= payable)
        .slice(0, 4);
}

export function countCartItems(carts = []) {
    return carts.reduce((total, item) => total + Number(item.qty), 0);
}

export function pricingSignature(carts = []) {
    return carts.map((item) => `${item.id}:${item.qty}`).join('|');
}