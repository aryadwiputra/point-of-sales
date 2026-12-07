import type { BadgeTone } from "@/Components/UI/Badge";

type TFunction = (key: string, options?: Record<string, unknown>) => string;
type StatusMeta = { label: string; tone: BadgeTone };
type StatusEntry = { key: string; tone: BadgeTone };

const map = (entries: Record<string, [string, BadgeTone]>): Record<string, StatusEntry> =>
    Object.fromEntries(
        Object.entries(entries).map(([value, [key, tone]]) => [value, { key, tone }]),
    ) as Record<string, StatusEntry>;

export const paymentStatus = map({
    paid: ['status.paid', 'success'],
    pending: ['status.pending', 'warning'],
    pending_approval: ['status.pendingApproval', 'slate'],
    unpaid: ['status.unpaid', 'danger'],
    partial: ['status.partial', 'primary'],
    overdue: ['status.overdue', 'danger'],
    failed: ['status.failed', 'danger'],
});

export const receivableStatus = map({
    paid: ['status.paid', 'success'],
    partial: ['status.partial', 'primary'],
    overdue: ['status.overdue', 'danger'],
    unpaid: ['status.unpaid', 'warning'],
});

export const payableStatus = map({
    paid: ['status.paid', 'success'],
    partial: ['status.partial', 'primary'],
    overdue: ['status.overdue', 'danger'],
    unpaid: ['status.unpaid', 'warning'],
});

export const purchaseOrderStatus = map({
    draft: ['status.draft', 'warning'],
    ordered: ['status.ordered', 'primary'],
    partial_received: ['status.partialReceived', 'primary'],
    completed: ['status.completed', 'success'],
    cancelled: ['status.cancelled', 'danger'],
});

export const supplierReturnStatus = map({
    draft: ['status.draft', 'warning'],
    completed: ['status.completed', 'success'],
    cancelled: ['status.cancelled', 'danger'],
});

export const stockTransferStatus = map({
    draft: ['status.draft', 'slate'],
    in_transit: ['status.inTransit', 'warning'],
    completed: ['status.completed', 'success'],
    cancelled: ['status.cancelShort', 'danger'],
});

export const crmCampaignStatus = map({
    draft: ['status.draft', 'slate'],
    ready: ['status.ready', 'primary'],
    processed: ['status.processed', 'success'],
    cancelled: ['status.cancelledLower', 'danger'],
});

export const dineOrderStatus = map({
    submitted: ['status.submitted', 'warning'],
    accepted: ['status.accepted', 'primary'],
    completed: ['status.completed', 'success'],
    rejected: ['status.rejected', 'danger'],
    cancelled: ['status.cancelled', 'slate'],
});

export const publicDineOrderStatus = map({
    submitted: ['status.submittedConfirm', 'warning'],
    accepted: ['status.accepted', 'primary'],
    completed: ['status.completed', 'success'],
    rejected: ['status.rejected', 'danger'],
    cancelled: ['status.cancelled', 'slate'],
});

export const dineBillStatus = map({
    open: ['status.open', 'primary'],
    pending_approval: ['status.pendingApproval', 'warning'],
    settled: ['status.settled', 'success'],
    void: ['status.void', 'danger'],
});

export const dineSessionStatus = map({
    open: ['status.open', 'primary'],
    closed: ['status.closed', 'slate'],
});

export const kitchenTicketStatus = map({
    open: ['status.open', 'primary'],
    ready: ['status.readyTicket', 'success'],
    cancelled: ['status.cancelled', 'danger'],
    closed: ['status.closed', 'slate'],
});

export const kitchenItemStatus = map({
    queued: ['status.queued', 'slate'],
    cooking: ['status.cooking', 'warning'],
    ready: ['status.readyTicket', 'success'],
    cancelled: ['status.cancelled', 'danger'],
});

export const salesReturnStatus = map({
    draft: ['status.draft', 'warning'],
    completed: ['status.completed', 'success'],
});

export const salesReturnType = map({
    refund_cash: ['status.refundCash', 'primary'],
    store_credit: ['status.storeCredit', 'success'],
});

export const orderType = map({
    in_store: ['status.inStore', 'primary'],
    takeaway: ['status.takeaway', 'warning'],
    delivery: ['status.delivery', 'success'],
    dine_in: ['status.dineIn', 'primary'],
});

export const cashierShiftStatus = map({
    open: ['status.shiftOpen', 'success'],
    closed: ['status.shiftClosed', 'slate'],
    force_closed: ['status.forceClosed', 'danger'],
});

export const cashierShiftDetailStatus = map({
    open: ['status.shiftActive', 'success'],
    closed: ['status.shiftClosedLong', 'slate'],
    force_closed: ['status.forceClosed', 'danger'],
});

export const stockOpnameStatus = map({
    draft: ['status.draft', 'warning'],
    finalized: ['status.finalized', 'success'],
});

export const agingBucketStatus = map({
    current: ['status.agingCurrent', 'success'],
    '0-30': ['status.aging0to30', 'success'],
    '31-60': ['status.aging31to60', 'warning'],
    '61-90': ['status.aging61to90', 'warning'],
    '90+': ['status.aging90plus', 'danger'],
    paid: ['status.paid', 'slate'],
});

export function statusMeta(
    statusMap: Record<string, StatusEntry>,
    value: string | null | undefined,
    t: TFunction,
    fallbackLabel?: string,
): StatusMeta {
    const entry = value ? statusMap[value] : undefined;
    if (entry) return { label: t(entry.key), tone: entry.tone };
    return { label: fallbackLabel ?? value ?? '-', tone: 'slate' };
}

export function voucherStatus(
    voucher: { is_used?: boolean; is_active?: boolean; starts_at?: string | null; expires_at?: string | null },
    t: TFunction,
): StatusMeta {
    if (voucher.is_used) return { label: t('status.used'), tone: 'slate' };
    if (!voucher.is_active) return { label: t('status.inactive'), tone: 'danger' };

    const startsAt = voucher.starts_at ? new Date(voucher.starts_at) : null;
    const expiresAt = voucher.expires_at ? new Date(voucher.expires_at) : null;
    const now = new Date();

    if (startsAt && startsAt > now) return { label: t('status.scheduled'), tone: 'warning' };
    if (expiresAt && expiresAt < now) return { label: t('status.expired'), tone: 'slate' };

    return { label: t('status.active'), tone: 'success' };
}
