import EmptyState from "@/Components/UI/EmptyState";
import { useEffect, useMemo, useRef } from "react";
import { loadChart } from "@/Utils/charts";
import { useTranslation } from "react-i18next";

function ChartCard({ title, subtitle, chartRef, hasData }) {
    const { t } = useTranslation();
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {title}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {subtitle}
                </p>
            </div>
            {hasData ? (
                <div className="h-72">
                    <canvas ref={chartRef} />
                </div>
            ) : (
                <EmptyState description={t("reports.insights.emptyPeriod")} />
            )}
        </div>
    );
}

export default function InsightsCharts({ salesByHour, salesByDay }) {
    const { t } = useTranslation();
    const salesHourChartRef = useRef(null);
    const salesHourChart = useRef(null);
    const salesDayChartRef = useRef(null);
    const salesDayChart = useRef(null);

    const hourChartData = useMemo(
        () => salesByHour.filter((item) => item.orders_count > 0 || item.revenue_total > 0),
        [salesByHour]
    );
    const dayChartData = useMemo(() => salesByDay, [salesByDay]);

    useEffect(() => {
        let cancelled = false;

        if (salesHourChart.current) {
            salesHourChart.current.destroy();
            salesHourChart.current = null;
        }
        if (!salesHourChartRef.current || !hourChartData.length) {
            return;
        }

        const canvas = salesHourChartRef.current;

        const init = async () => {
        const Chart = await loadChart();
        if (cancelled) return;

        salesHourChart.current = new Chart(canvas, {
            type: "bar",
            data: {
                labels: hourChartData.map((item) => item.label),
                datasets: [
                    {
                        label: t("reports.insights.omzet"),
                        data: hourChartData.map((item) => item.revenue_total),
                        backgroundColor: "#3b82f6",
                        borderRadius: 8,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false,
                    },
                },
            },
        });
        };

        init();

        return () => {
            cancelled = true;
            salesHourChart.current?.destroy();
            salesHourChart.current = null;
        };
    }, [hourChartData, t]);

    useEffect(() => {
        let cancelled = false;

        if (salesDayChart.current) {
            salesDayChart.current.destroy();
            salesDayChart.current = null;
        }
        if (!salesDayChartRef.current || !dayChartData.length) {
            return;
        }

        const canvas = salesDayChartRef.current;

        const init = async () => {
        const Chart = await loadChart();
        if (cancelled) return;

        salesDayChart.current = new Chart(canvas, {
            type: "line",
            data: {
                labels: dayChartData.map((item) => item.label),
                datasets: [
                    {
                        label: t("reports.insights.omzet"),
                        data: dayChartData.map((item) => item.revenue_total),
                        borderColor: "#10b981",
                        backgroundColor: "rgba(16, 185, 129, 0.15)",
                        fill: true,
                        tension: 0.35,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false,
                    },
                },
            },
        });
        };

        init();

        return () => {
            cancelled = true;
            salesDayChart.current?.destroy();
            salesDayChart.current = null;
        };
    }, [dayChartData, t]);

    return (
        <div data-tour="reports-table" className="grid gap-6 xl:grid-cols-2">
            <ChartCard
                title={t("reports.insights.salesByHour")}
                subtitle={t("reports.insights.salesByHourDesc")}
                chartRef={salesHourChartRef}
                hasData={hourChartData.length > 0}
            />
            <ChartCard
                title={t("reports.insights.salesByDay")}
                subtitle={t("reports.insights.salesByDayDesc")}
                chartRef={salesDayChartRef}
                hasData={dayChartData.length > 0}
            />
        </div>
    );
}