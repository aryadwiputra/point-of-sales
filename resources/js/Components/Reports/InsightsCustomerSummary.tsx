import SummaryCard from "@/Components/Reports/SummaryCard";
import { formatCurrency, formatPercentage } from "@/Utils/format";
import {
    IconClock,
    IconCoin,
    IconTrendingUp,
    IconUsers,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function InsightsCustomerSummary({
    repeatSummary,
    stockCoverageSummary,
}) {
    const { t } = useTranslation();
    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
                title={t("reports.insights.customerActive")}
                value={(repeatSummary.active_customers ?? 0).toLocaleString("id-ID")}
                description={t("reports.insights.newCustomers", {
                    count: repeatSummary.new_customers ?? 0,
                })}
                icon={IconUsers}
                gradient="from-accent-500 to-accent-700"
            />
            <SummaryCard
                title={t("members.repeatRate")}
                value={`${formatPercentage(repeatSummary.repeat_rate ?? 0)}%`}
                description={t("reports.insights.repeatCustomersCount", {
                    count: repeatSummary.repeat_customers ?? 0,
                })}
                icon={IconTrendingUp}
                gradient="from-violet-500 to-violet-700"
            />
            <SummaryCard
                title={t("reports.insights.memberRevenueShare")}
                value={`${formatPercentage(repeatSummary.member_revenue_share ?? 0)}%`}
                description={formatCurrency(
                    repeatSummary.member_revenue_total ?? 0
                )}
                icon={IconCoin}
                gradient="from-teal-500 to-teal-700"
            />
            <SummaryCard
                title={t("reports.insights.stockAttention")}
                value={(
                    (stockCoverageSummary.critical ?? 0) +
                    (stockCoverageSummary.low ?? 0)
                ).toLocaleString("id-ID")}
                description={t("reports.insights.windowDays", {
                    count: stockCoverageSummary.window_days ?? 0,
                })}
                icon={IconClock}
                gradient="from-danger-500 to-danger-700"
            />
        </div>
    );
}