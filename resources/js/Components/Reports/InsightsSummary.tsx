import SummaryCard from "@/Components/Reports/SummaryCard";
import { formatCurrency } from "@/Utils/format";
import {
    IconCoin,
    IconPackage,
    IconReceipt2,
    IconUsers,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function InsightsSummary({ summary, cashierPerformance }) {
    const { t } = useTranslation();
    return (
        <div data-tour="reports-summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
                title={t("dashboard.chartRevenue")}
                value={formatCurrency(summary?.revenue_total ?? 0)}
                description={t("reports.insights.ordersCount", { count: summary?.orders_count ?? 0 })}
                icon={IconReceipt2}
                gradient="from-primary-500 to-primary-700"
            />
            <SummaryCard
                title={t("reports.profitAmount")}
                value={formatCurrency(summary?.profit_total ?? 0)}
                description={t("reports.insights.averageOrder", {
                    amount: formatCurrency(summary?.average_order ?? 0),
                })}
                icon={IconCoin}
                gradient="from-success-500 to-success-700"
            />
            <SummaryCard
                title={t("reports.sales.itemsSold")}
                value={(summary?.items_sold ?? 0).toLocaleString("id-ID")}
                description={t("reports.insights.manualDiscountDesc", {
                    amount: formatCurrency(summary?.manual_discount_total ?? 0),
                })}
                icon={IconPackage}
                gradient="from-warning-500 to-warning-700"
            />
            <SummaryCard
                title={t("reports.insights.activeCashiersFilter")}
                value={cashierPerformance.length.toLocaleString("id-ID")}
                description={t("reports.insights.cashierLeaderboard")}
                icon={IconUsers}
                gradient="from-fuchsia-500 to-fuchsia-700"
            />
        </div>
    );
}