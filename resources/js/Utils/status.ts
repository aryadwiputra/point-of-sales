import type { BadgeTone } from "@/Components/UI/Badge";

type StatusMeta = { label: string; tone: BadgeTone };
const map = (entries: Record<string, [string, BadgeTone]>): Record<string, StatusMeta> =>
    Object.fromEntries(
        Object.entries(entries).map(([value, [label, tone]]) => [value, { label, tone }]),
    ) as Record<string, StatusMeta>;
export const paymentStatus = map({
    paid: ['Lunas', 'success'],
    pending: ['Menunggu', 'warning'],
    pending_approval: ['Menunggu Approval', 'slate'],
    unpaid: ['Belum Lunas', 'danger'],
    partial: ['Parsial', 'primary'],
    overdue: ['Jatuh Tempo', 'danger'],
    failed: ['Gagal', 'danger'],
});

export const receivableStatus = map({
    paid: ['Lunas', 'success'],
    partial: ['Parsial', 'primary'],
    overdue: ['Jatuh Tempo', 'danger'],
    unpaid: ['Belum Lunas', 'warning'],
});

export const payableStatus = map({
    paid: ['Lunas', 'success'],
    partial: ['Parsial', 'primary'],
    overdue: ['Jatuh Tempo', 'danger'],
    unpaid: ['Belum Lunas', 'warning'],
});

export const purchaseOrderStatus = map({
    draft: ['Draft', 'warning'],
    ordered: ['Dipesan', 'primary'],
    partial_received: ['Sebagian Diterima', 'primary'],
    completed: ['Selesai', 'success'],
    cancelled: ['Dibatalkan', 'danger'],
});

export const supplierReturnStatus = map({
    draft: ['Draft', 'warning'],
    completed: ['Selesai', 'success'],
    cancelled: ['Dibatalkan', 'danger'],
});

export const stockTransferStatus = map({
    draft: ['Draft', 'slate'],
    in_transit: ['In Transit', 'warning'],
    completed: ['Selesai', 'success'],
    cancelled: ['Batal', 'danger'],
});

export const crmCampaignStatus = map({
    draft: ['draft', 'slate'],
    ready: ['ready', 'primary'],
    processed: ['processed', 'success'],
    cancelled: ['cancelled', 'danger'],
});

export const dineOrderStatus = map({
    submitted: ['Menunggu', 'warning'],
    accepted: ['Diterima', 'primary'],
    completed: ['Selesai', 'success'],
    rejected: ['Ditolak', 'danger'],
    cancelled: ['Dibatalkan', 'slate'],
});

export const publicDineOrderStatus = map({
    submitted: ['Menunggu Konfirmasi', 'warning'],
    accepted: ['Diterima', 'primary'],
    completed: ['Selesai', 'success'],
    rejected: ['Ditolak', 'danger'],
    cancelled: ['Dibatalkan', 'slate'],
});

export const dineBillStatus = map({
    open: ['Terbuka', 'primary'],
    pending_approval: ['Menunggu Approval', 'warning'],
    settled: ['Lunas', 'success'],
    void: ['Dibatalkan', 'danger'],
});

export const dineSessionStatus = map({
    open: ['Terbuka', 'primary'],
    closed: ['Ditutup', 'slate'],
});

export const kitchenTicketStatus = map({
    open: ['Terbuka', 'primary'],
    ready: ['Siap', 'success'],
    cancelled: ['Dibatalkan', 'danger'],
    closed: ['Ditutup', 'slate'],
});

export const kitchenItemStatus = map({
    queued: ['Antrian', 'slate'],
    cooking: ['Dimasak', 'warning'],
    ready: ['Siap', 'success'],
    cancelled: ['Dibatalkan', 'danger'],
});

export const salesReturnStatus = map({
    draft: ['Draft', 'warning'],
    completed: ['Selesai', 'success'],
});

export const salesReturnType = map({
    refund_cash: ['Refund Tunai', 'primary'],
    store_credit: ['Kredit Toko', 'success'],
});

export const orderType = map({
    in_store: ['Di Toko', 'primary'],
    takeaway: ['Bawa Pulang', 'warning'],
    delivery: ['Dikirim', 'success'],
    dine_in: ['Dine In', 'primary'],
});

export const cashierShiftStatus = map({
    open: ['Open', 'success'],
    closed: ['Closed', 'slate'],
    force_closed: ['Force Closed', 'danger'],
});

export const cashierShiftDetailStatus = map({
    open: ['Shift Aktif', 'success'],
    closed: ['Shift Closed', 'slate'],
    force_closed: ['Force Closed', 'danger'],
});

export const stockOpnameStatus = map({
    draft: ['Draft', 'warning'],
    finalized: ['Finalized', 'success'],
});

export const agingBucketStatus = map({
    current: ['Belum Jatuh Tempo', 'success'],
    '0-30': ['1-30 Hari', 'success'],
    '31-60': ['31-60 Hari', 'warning'],
    '61-90': ['61-90 Hari', 'warning'],
    '90+': ['90+ Hari', 'danger'],
    paid: ['Lunas', 'slate'],
});

export function statusMeta(statusMap: Record<string, StatusMeta>, value: string, fallbackLabel = value): StatusMeta {
    return statusMap[value] ?? { label: fallbackLabel ?? '-', tone: 'slate' };
}

export function voucherStatus(voucher: { is_used?: boolean; is_active?: boolean; starts_at?: string | null; expires_at?: string | null }): { label: string; tone: "slate" | "danger" | "warning" | "success" } {
    if (voucher.is_used) return { label: 'Sudah Dipakai', tone: 'slate' };
    if (!voucher.is_active) return { label: 'Nonaktif', tone: 'danger' };

    const startsAt = voucher.starts_at ? new Date(voucher.starts_at) : null;
    const expiresAt = voucher.expires_at ? new Date(voucher.expires_at) : null;
    const now = new Date();

    if (startsAt && startsAt > now) return { label: 'Terjadwal', tone: 'warning' };
    if (expiresAt && expiresAt < now) return { label: 'Expired', tone: 'slate' };

    return { label: 'Aktif', tone: 'success' };
}
