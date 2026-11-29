import { describe, expect, it } from 'vitest';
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
        expect(statusMeta(paymentStatus, 'paid')).toEqual({ label: 'Lunas', tone: 'success' });
        expect(statusMeta(cashierShiftStatus, 'force_closed')).toEqual({
            label: 'Force Closed',
            tone: 'danger',
        });
        expect(statusMeta(stockOpnameStatus, 'draft')).toEqual({ label: 'Draft', tone: 'warning' });
        expect(statusMeta(agingBucketStatus, '90+')).toEqual({ label: '90+ Hari', tone: 'danger' });
    });

    it('falls back for unknown statuses', () => {
        expect(statusMeta(paymentStatus, 'unknown')).toEqual({ label: 'unknown', tone: 'slate' });
        expect(statusMeta(paymentStatus, null)).toEqual({ label: '-', tone: 'slate' });
    });

    it('derives voucher status from state and dates', () => {
        expect(voucherStatus({ is_used: true })).toEqual({ label: 'Sudah Dipakai', tone: 'slate' });
        expect(voucherStatus({ is_active: false })).toEqual({ label: 'Nonaktif', tone: 'danger' });
        expect(voucherStatus({ is_active: true })).toEqual({ label: 'Aktif', tone: 'success' });
        expect(voucherStatus({ is_active: true, starts_at: '2999-01-01' })).toEqual({
            label: 'Terjadwal',
            tone: 'warning',
        });
        expect(voucherStatus({ is_active: true, expires_at: '2000-01-01' })).toEqual({
            label: 'Expired',
            tone: 'slate',
        });
    });
});
