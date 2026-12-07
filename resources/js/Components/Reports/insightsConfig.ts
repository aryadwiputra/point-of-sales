type Translate = (key: string) => string;

export const coverageStatusConfig = {
    critical: {
        key: "reports.insights.coverage.critical",
        className:
            "bg-danger-100 text-danger-700 dark:bg-danger-950/50 dark:text-danger-300",
    },
    low: {
        key: "reports.insights.coverage.low",
        className:
            "bg-warning-100 text-warning-700 dark:bg-warning-950/50 dark:text-warning-300",
    },
    healthy: {
        key: "reports.insights.coverage.healthy",
        className:
            "bg-success-100 text-success-700 dark:bg-success-950/50 dark:text-success-300",
    },
    no_movement: {
        key: "reports.insights.coverage.noMovement",
        className:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
};

export const promoStatusConfig = {
    active: {
        key: "reports.insights.promoStatus.active",
        className:
            "bg-success-100 text-success-700 dark:bg-success-950/50 dark:text-success-300",
    },
    scheduled: {
        key: "reports.insights.promoStatus.scheduled",
        className:
            "bg-accent-100 text-accent-700 dark:bg-accent-950/50 dark:text-accent-300",
    },
    expired: {
        key: "reports.insights.promoStatus.expired",
        className:
            "bg-warning-100 text-warning-700 dark:bg-warning-950/50 dark:text-warning-300",
    },
    inactive: {
        key: "reports.insights.promoStatus.inactive",
        className:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
};

export const promoKindLabel = {
    standard_discount: "reports.insights.promoKind.standardDiscount",
    qty_break: "reports.insights.promoKind.qtyBreak",
    bundle_price: "reports.insights.promoKind.bundle",
    buy_x_get_y: "reports.insights.promoKind.bxgy",
};

export const crmCampaignTypeLabel = {
    promo_broadcast: "reports.insights.campaignType.promoBroadcast",
    invoice_share: "reports.insights.campaignType.invoiceShare",
    due_date_reminder: "reports.insights.campaignType.dueReminder",
    repeat_order_reminder: "reports.insights.campaignType.repeatOrder",
};

export function coverageStatusLabel(key: string, t: Translate): string {
    const entry = coverageStatusConfig[key] ?? coverageStatusConfig.no_movement;
    return t(entry.key);
}

export function promoStatusLabel(key: string, t: Translate): string {
    const entry = promoStatusConfig[key] ?? promoStatusConfig.inactive;
    return t(entry.key);
}
