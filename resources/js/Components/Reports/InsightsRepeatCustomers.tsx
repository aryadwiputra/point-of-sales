import Table from "@/Components/UI/Table";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function InsightsRepeatCustomers({ repeatCustomerMetrics }) {
    const { t } = useTranslation();
    const repeatSummary = repeatCustomerMetrics?.summary || {};
    const topRepeatCustomers = repeatCustomerMetrics?.top_customers || [];

    return (
        <Table.Card title={t("reports.insights.repeatCustomers")}>
            <div className="mb-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Repeat Revenue
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.repeat_revenue_total ?? 0
                        )}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Revenue Member
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.member_revenue_total ?? 0
                        )}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Revenue Non-Member
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(
                            repeatSummary.non_member_revenue_total ?? 0
                        )}
                    </p>
                </div>
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>{t("customers.title")}</Table.Th>
                        <Table.Th>{t("common.labels.status")}</Table.Th>
                        <Table.Th className="text-right">Transaksi</Table.Th>
                        <Table.Th className="text-right">{t("reports.insights.omzet")}</Table.Th>
                        <Table.Th className="text-right">Avg Basket</Table.Th>
                        <Table.Th>{t("reports.insights.lastPurchase")}</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {topRepeatCustomers.length > 0 ? (
                        topRepeatCustomers.map((item) => (
                            <tr key={item.customer_id}>
                                <Table.Td>
                                    <div>
                                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                                            {item.customer_name}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {item.loyalty_tier
                                                ? item.loyalty_tier
                                                      .replace("_", " ")
                                                      .toUpperCase()
                                                : t("reports.insights.nonMember")}
                                        </p>
                                    </div>
                                </Table.Td>
                                <Table.Td>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                            item.is_loyalty_member
                                                ? "bg-success-100 text-success-700 dark:bg-success-950/50 dark:text-success-300"
                                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                        }`}
                                    >
                                        {item.is_loyalty_member
                                            ? t("reports.insights.member")
                                            : t("reports.insights.nonMember")}
                                    </span>
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {item.orders_count}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {formatCurrency(item.revenue_total)}
                                </Table.Td>
                                <Table.Td className="text-right">
                                    {formatCurrency(item.average_basket)}
                                </Table.Td>
                                <Table.Td>
                                    {formatDateTime(item.last_purchase_at, {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </Table.Td>
                            </tr>
                        ))
                    ) : (
                        <Table.Empty
                            colSpan={6}
                            message={t("reports.insights.emptyRepeat")}
                        />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}