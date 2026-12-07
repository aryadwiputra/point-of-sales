import { describe, expect, it } from 'vitest';

const t = (key: string) => key;
import {
    agingBucketStatus,
    cashierShiftStatus,
    paymentStatus,
    statusMeta,
    stockOpnameStatus,
    voucherStatus,
} from './status';

describe('status utilities', () => {
    it('maps known statuses to labels and tones', () => {
        expect(statusMeta(paymentStatus, 'paid', t)).toEqual({ label: 'status.paid', tone: 'success' });
        expect(statusMeta(cashierShiftStatus, 'force_closed', t)).toEqual({
            label: 'status.forceClosed',
            tone: 'danger',
        });
        expect(statusMeta(stockOpnameStatus, 'draft', t)).toEqual({ label: 'status.draft', tone: 'warning' });
        expect(statusMeta(agingBucketStatus, '90+', t)).toEqual({ label: 'status.aging90plus', tone: 'danger' });
    });

    it('falls back for unknown statuses', () => {
        expect(statusMeta(paymentStatus, 'unknown', t)).toEqual({ label: 'unknown', tone: 'slate' });
        expect(statusMeta(paymentStatus, null, t)).toEqual({ label: '-', tone: 'slate' });
    });

    it('derives voucher status from state and dates', () => {
        expect(voucherStatus({ is_used: true }, t)).toEqual({ label: 'status.used', tone: 'slate' });
        expect(voucherStatus({ is_active: false }, t)).toEqual({ label: 'status.inactive', tone: 'danger' });
        expect(voucherStatus({ is_active: true }, t)).toEqual({ label: 'status.active', tone: 'success' });
        expect(voucherStatus({ is_active: true, starts_at: '2999-01-01' }, t)).toEqual({
            label: 'status.scheduled',
            tone: 'warning',
        });
        expect(voucherStatus({ is_active: true, expires_at: '2000-01-01' }, t)).toEqual({
            label: 'status.expired',
            tone: 'slate',
        });
    });
});
