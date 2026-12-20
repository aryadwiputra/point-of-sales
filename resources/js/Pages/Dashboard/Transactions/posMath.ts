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

/* ------------------------------------------------------------------ */
/* Offline cart (Phase B) — pure line operations                       */
/* ------------------------------------------------------------------ */

/** Modifier resolved from a product's modifier groups, ready to render. */
export type OfflineModifier = {
    id: number;
    name: string;
    price_delta: number;
};

/** Extras passed when building an offline cart line. */
export type OfflineLineExtras = {
    modifiers?: OfflineModifier[];
    note?: string | null;
};

/** A product/unit reference used to build an offline cart line. */
export type OfflineLineProduct = {
    // POS product ids arrive from the server as number|string (ProductEntity.id).
    id: number | string;
    title: string;
    image?: string | null;
    sell_price?: number;
};

export type OfflineLineUnit = {
    unit_id?: number;
    code?: string;
    sell_price?: number;
};

/** An offline cart line: mirrors the server cart shape the POS renders. */
export type OfflineCartLine = {
    id: string;
    qty: number;
    price: number;
    unit_price: number;
    product: { id: number | string; title: string; image: string | null; sell_price: number };
    product_id: number | string;
    unit_id: number | null;
    unit: { id: number; code: string } | null;
    modifiers: OfflineModifier[];
    note: string | null;
    added_at: string;
};

/**
 * Build a cart line that mirrors the server cart shape the POS renders:
 * `{ id, qty, price, product, modifiers, note }`. Offline lines get a
 * client-generated id so they never collide with server cart ids.
 */
export function offlineLineSignature(
    product: OfflineLineProduct,
    unit: OfflineLineUnit | null = null,
    extras: OfflineLineExtras = {}
): string {
    const modifiers = (extras.modifiers ?? []).map((m) => m.id).sort().join(",");
    const note = extras.note ? "n" : "";

    return `${product.id}|${unit?.unit_id ?? "base"}|${modifiers || "-"}|${note}`;
}

export function buildOfflineCartLine(
    product: OfflineLineProduct,
    unit: OfflineLineUnit | null = null,
    qty = 1,
    extras: OfflineLineExtras = {}
): OfflineCartLine {
    const basePrice = unit ? Number(unit.sell_price) : Number(product.sell_price);
    const modifierDeltas = (extras.modifiers ?? []).reduce(
        (total, modifier) => total + Number(modifier.price_delta ?? 0),
        0
    );

    return {
        id: `offline-${offlineLineSignature(product, unit, extras)}`,
        qty: Number(qty),
        price: (basePrice + modifierDeltas) * Number(qty),
        unit_price: basePrice + modifierDeltas,
        product: {
            id: product.id,
            title: product.title,
            image: product.image ?? null,
            sell_price: basePrice,
        },
        // Flattened for the offline checkout payload, which maps cart lines
        // to `{ product_id, unit_id, qty }`.
        product_id: product.id,
        unit_id: unit?.unit_id ?? null,
        unit: unit ? { id: unit.unit_id, code: unit.code } : null,
        modifiers: (extras.modifiers ?? []).map((modifier) => ({
            id: modifier.id,
            name: modifier.name,
            price_delta: Number(modifier.price_delta ?? 0),
        })),
        note: extras.note ?? null,
        added_at: new Date().toISOString(),
    };
}

/**
 * Merge a line into the cart: same product + unit + note increments qty,
 * a distinct combination becomes a new line. Pure — returns a new array.
 */
export function mergeOfflineCartLine(
    items: OfflineCartLine[],
    line: OfflineCartLine
): OfflineCartLine[] {
    const signature = (item: OfflineCartLine) =>
        `${item.product?.id ?? ""}|${item.unit?.id ?? ""}|${item.note ?? ""}`;

    const target = items.find(
        (item) =>
            signature(item) === signature(line) &&
            JSON.stringify(
                (item.modifiers ?? []).map((m) => m.id).sort()
            ) ===
                JSON.stringify(
                    (line.modifiers ?? []).map((m) => m.id).sort()
                )
    );

    if (!target) return [...items, line];

    return items.map((item) =>
        item === target
            ? {
                  ...item,
                  qty: Number(item.qty) + Number(line.qty),
                  price: item.unit_price * (Number(item.qty) + Number(line.qty)),
              }
            : item
    );
}

/** Sum of every offline line (unit price × qty, modifiers included). */
export function offlineCartSubtotal(items: OfflineCartLine[] = []): number {
    return items.reduce(
        (total, item) =>
            total + Number(item.unit_price ?? item.price ?? 0) * Number(item.qty),
        0
    );
}

/**
 * A pricing preview built from offline prices (no promo/voucher/tax engine
 * offline). Mirrors the `{ items, summary }` shape the pricing hook reads so
 * the rest of the POS keeps working unchanged.
 */
export function buildOfflinePricingPreview(items: OfflineCartLine[] = []) {
    const baseSubtotal = offlineCartSubtotal(items);

    return {
        items: items.map((item) => ({
            cart_id: item.id,
            line_total: item.unit_price * item.qty,
            effective_unit_price: item.unit_price,
            base_unit_price: item.product?.sell_price ?? item.unit_price,
        })),
        summary: {
            base_subtotal: baseSubtotal,
            promo_discount_total: 0,
            subtotal_after_promo: baseSubtotal,
            voucher_discount_total: 0,
            loyalty_discount_total: 0,
            manual_discount_total: 0,
            shipping_cost: 0,
            tax_total: 0,
            grand_total: baseSubtotal,
        },
    };
}