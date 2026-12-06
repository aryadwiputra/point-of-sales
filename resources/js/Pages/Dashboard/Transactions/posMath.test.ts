import { describe, expect, it } from 'vitest';
import {
    countCartItems,
    quickCashAmounts,
    pricingSignature,
    summarizePricing,
} from './posMath';

describe('posMath', () => {
    it('summarizes a pricing preview', () => {
        const totals = summarizePricing({
            summary: {
                base_subtotal: 100000,
                promo_discount_total: 5000,
                subtotal_after_promo: 95000,
                voucher_discount_total: 0,
                loyalty_discount_total: 0,
                tax_total: 10450,
                grand_total: 105450,
            },
        });

        expect(totals.baseSubtotal).toBe(100000);
        expect(totals.payable).toBe(105450);
    });

    it('falls back to the cart total when the preview is empty', () => {
        expect(summarizePricing({}, 75000).baseSubtotal).toBe(75000);
        expect(summarizePricing(null, 75000).payable).toBe(0);
    });

    it('builds quick cash amounts around the payable total', () => {
        expect(quickCashAmounts(0)).toEqual([]);
        expect(quickCashAmounts(55000)).toEqual([55000, 60000, 100000]);
    });

    it('counts cart quantities and builds a pricing signature', () => {
        const carts = [
            { id: 3, qty: 2 },
            { id: 7, qty: 1 },
        ];

        expect(countCartItems(carts)).toBe(3);
        expect(pricingSignature(carts)).toBe('3:2|7:1');
    });
});