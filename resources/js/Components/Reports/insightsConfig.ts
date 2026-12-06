export const coverageStatusConfig = {
    critical: {
        label: "Kritis",
        className:
            "bg-danger-100 text-danger-700 dark:bg-danger-950/50 dark:text-danger-300",
    },
    low: {
        label: "Rendah",
        className:
            "bg-warning-100 text-warning-700 dark:bg-warning-950/50 dark:text-warning-300",
    },
    healthy: {
        label: "Sehat",
        className:
            "bg-success-100 text-success-700 dark:bg-success-950/50 dark:text-success-300",
    },
    no_movement: {
        label: "Tidak Bergerak",
        className:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
};

export const promoStatusConfig = {
    active: {
        label: "Aktif",
        className:
            "bg-success-100 text-success-700 dark:bg-success-950/50 dark:text-success-300",
    },
    scheduled: {
        label: "Terjadwal",
        className:
            "bg-accent-100 text-accent-700 dark:bg-accent-950/50 dark:text-accent-300",
    },
    expired: {
        label: "Berakhir",
        className:
            "bg-warning-100 text-warning-700 dark:bg-warning-950/50 dark:text-warning-300",
    },
    inactive: {
        label: "Nonaktif",
        className:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
};

export const promoKindLabel = {
    standard_discount: "Discount",
    qty_break: "Grosir",
    bundle_price: "Bundle",
    buy_x_get_y: "BXGY",
};

export const crmCampaignTypeLabel = {
    promo_broadcast: "Promo Broadcast",
    invoice_share: "Invoice Share",
    due_date_reminder: "Due Reminder",
    repeat_order_reminder: "Repeat Order",
};