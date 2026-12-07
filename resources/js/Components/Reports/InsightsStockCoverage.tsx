import Table from "@/Components/UI/Table";
import { coverageStatusConfig, coverageStatusLabel } from "@/Components/Reports/insightsConfig";
import { formatDateTime, formatNumber, formatPercentage } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function InsightsStockCoverage({ stockCoverage }) {
    const { t } = useTranslation();
    const stockCoverageSummary = stockCoverage?.summary || {};
    const stockCoverageProducts = stockCoverage?.products || [];

    return (
        <Table.Card title={t("reports.insights.stockCoverage")}>
            <div className="mb-4 grid gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("reports.insights.criticalStock")}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatNumber(stockCoverageSummary.critical ?? 0)}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("reports.insights.lowStock")}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatNumber(stockCoverageSummary.low ?? 0)}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("reports.insights.healthyStock")}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatNumber(stockCoverageSummary.healthy ?? 0)}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("reports.insights.noMovement")}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {formatNumber(stockCoverageSummary.no_movement ?? 0)}
                    </p>
                </div>
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>{t("products.title")}</Table.Th>
                        <Table.Th>{t("common.labels.status")}</Table.Th>
                        <Table.Th className="text-right">{t("reports.insights.stock")}</Table.Th>
                        <Table.Th className="text-right">{t("reports.insights.qtySold")}</Table.Th>
                        <Table.Th className="text-right">{t("reports.insights.avgPerDay")}</Table.Th>
                        <Table.Th className="text-right">{t("reports.insights.coverageColumn")}</Table.Th>
                        <Table.Th>{t("reports.insights.lastSold")}</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {stockCoverageProducts.length > 0 ? (
                        stockCoverageProducts.map((item) => {
                            const status =
                                coverageStatusConfig[
                                    item.coverage_status
                                ] || coverageStatusConfig.no_movement;

                            return (
                                <tr key={item.product_id}>
                                    <Table.Td>
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {item.product_title}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {item.category_name ||
                                                    "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                        >
                                            {coverageStatusLabel(item.coverage_status, t)}
                                        </span>
                                    </Table.Td>
                                    <Table.Td className="text-right">
                                        {item.current_stock}
                                    </Table.Td>
                                    <Table.Td className="text-right">
                                        {item.qty_sold}
                                    </Table.Td>
                                    <Table.Td className="text-right">
                                        {formatPercentage(
                                            item.average_daily_qty
                                        )}
                                    </Table.Td>
                                    <Table.Td className="text-right">
                                        {item.coverage_days === null
                                            ? "-"
                                            : `${formatPercentage(
                                                  item.coverage_days
                                              )} hari`}
                                    </Table.Td>
                                    <Table.Td>
                                        {formatDateTime(
                                            item.last_sold_at,
                                            {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            }
                                        )}
                                    </Table.Td>
                                </tr>
                            );
                        })
                    ) : (
                        <Table.Empty
                            colSpan={7}
                            message={t("reports.insights.emptyCoverage")}
                        />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}