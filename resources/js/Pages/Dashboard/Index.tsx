import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link } from "@inertiajs/react";
import { useEffect, useMemo, useRef } from "react";
import { loadChart } from "@/Utils/charts";
import SetupChecklist from "@/Components/App/SetupChecklist";
import PageHeader from "@/Components/UI/PageHeader";
import Card from "@/Components/UI/Card";
import { default as UIStatCard } from "@/Components/UI/StatCard";
import {
    IconBox,
    IconCategory,
    IconMoneybag,
    IconUsers,
    IconCoin,
    IconReceipt,
    IconTrendingUp,
    IconShoppingCart,
    IconChartBar,
    IconClock,
    IconAlertTriangle,
    IconPackageOff,
    IconTarget,
    IconMapPin,
    IconWallet,
} from "@tabler/icons-react";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

// List Card Component
function ListCard({ title, subtitle, icon: Icon, children, emptyMessage, ...rest }) {
    return (
        <Card
            {...rest}
            title={title}
            description={subtitle}
            icon={<Icon size={18} />}
        >
            {children || (
                <div className="flex h-32 items-center justify-center text-sm text-slate-400 dark:text-slate-500">
                    {emptyMessage}
                </div>
            )}
        </Card>
    );
}

export default function Dashboard({
    totalCategories,
    totalProducts,
    totalTransactions,
    totalCustomers,
    revenueTrend,
    todayTransactions,
    todaySales = 0,
    todayProfit = 0,
    monthlyTarget = 0,
    currentMonthSales = 0,
    topProducts = [],
    slowMovingProducts = [],
    recentTransactions = [],
    topCustomers = [],
    topLocations = [],
    lowStockProducts = [],
    activeShifts = [],
    setupChecklist = {},
}) {
    const { t } = useTranslation();
    const chartRef = useRef(null);
    const chartInstance = useRef(null);

    const chartData = useMemo(() => revenueTrend ?? [], [revenueTrend]);

    // Setup chart
    useEffect(() => {
        let cancelled = false;

        if (chartInstance.current) {
            chartInstance.current.destroy();
            chartInstance.current = null;
        }

        if (!chartRef.current || !chartData.length) return;

        const canvas = chartRef.current;
        const labels = chartData.map((item) => item.label);
        const totals = chartData.map((item) => item.total);

        const ctx = canvas.getContext("2d");
        const gradient = ctx.createLinearGradient(0, 0, 0, 200);
        gradient.addColorStop(0, "rgba(99, 102, 241, 0.3)");
        gradient.addColorStop(1, "rgba(99, 102, 241, 0.01)");

        const init = async () => {
        const Chart = await loadChart();
        if (cancelled) return;

        chartInstance.current = new Chart(canvas, {
            type: "line",
            data: {
                labels,
                datasets: [
                    {
                        label: t("dashboard.chartRevenue"),
                        data: totals,
                        borderColor: "#6366f1",
                        backgroundColor: gradient,
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0,
                        pointHoverRadius: 6,
                        pointHoverBackgroundColor: "#6366f1",
                        pointHoverBorderColor: "#fff",
                        pointHoverBorderWidth: 2,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: "index",
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "#1e293b",
                        titleColor: "#f1f5f9",
                        bodyColor: "#f1f5f9",
                        padding: 12,
                        borderRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: (ctx) => formatCurrency(ctx.raw),
                        },
                    },
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => formatCurrency(value),
                            color: "#94a3b8",
                            font: { size: 11 },
                        },
                        grid: {
                            color: "rgba(148, 163, 184, 0.1)",
                            drawBorder: false,
                        },
                        border: { display: false },
                    },
                    x: {
                        ticks: {
                            color: "#94a3b8",
                            font: { size: 11 },
                        },
                        grid: { display: false },
                        border: { display: false },
                    },
                },
            },
        });
        };

        init();

        return () => {
            cancelled = true;
            chartInstance.current?.destroy();
            chartInstance.current = null;
        };
    }, [chartData, t]);

    return (
        <>
            <Head title={t("dashboard.title")} />

            <div className="space-y-6">
                {/* Header */}
                <div data-tour="dashboard-header">
                    <PageHeader
                        title={t("dashboard.title")}
                        description={t("dashboard.subtitle")}
                        actions={
                            <Link
                                href={route("transactions.index")}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors shadow-lg shadow-primary-500/30"
                            >
                                <IconShoppingCart size={18} />
                                <span>{t("transactions.newTransaction")}</span>
                            </Link>
                        }
                    />
                </div>

                {/* Setup Checklist */}
                <SetupChecklist checklist={setupChecklist} />

                {/* Main Stat Cards - Reorganized */}
                <div
                    data-tour="dashboard-stats"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                    <UIStatCard
                        title={t("dashboard.todaySales")}
                        value={formatCurrency(todaySales)}
                        subtitle={t("dashboard.todaySalesHint")}
                        icon={IconCoin}
                        gradient="from-primary-500 to-primary-700"
                    />
                    <UIStatCard
                        title={t("dashboard.todayProfit")}
                        value={formatCurrency(todayProfit)}
                        subtitle={t("dashboard.todayProfitHint")}
                        icon={IconTrendingUp}
                        gradient="from-success-500 to-success-700"
                        trend="up"
                    />
                    <UIStatCard
                        title={t("dashboard.monthlyTarget")}
                        icon={IconTarget}
                        gradient="from-indigo-500 to-indigo-700"
                        progress={{ current: currentMonthSales, target: monthlyTarget }}
                        subtitle={`${formatCurrency(currentMonthSales)} / ${formatCurrency(monthlyTarget)}`}
                    />
                    <UIStatCard
                        title={t("dashboard.todayTransactions")}
                        value={todayTransactions}
                        subtitle={t("common.labels.transactions")}
                        icon={IconClock}
                        gradient="from-warning-500 to-warning-600"
                    />
                </div>

                {/* Secondary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <UIStatCard
                        title={t("dashboard.widgets.totalCategories")}
                        value={totalCategories}
                        icon={IconCategory}
                        tone="slate"
                        className="transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    />
                    <UIStatCard
                        title={t("dashboard.widgets.totalProducts")}
                        value={totalProducts}
                        icon={IconBox}
                        tone="slate"
                        className="transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    />
                    <UIStatCard
                        title={t("dashboard.widgets.totalTransactions")}
                        value={totalTransactions}
                        icon={IconMoneybag}
                        tone="slate"
                        className="transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    />
                    <UIStatCard
                        title={t("dashboard.totalCustomers")}
                        value={totalCustomers}
                        icon={IconUsers}
                        tone="slate"
                        className="transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    />
                </div>

                {/* Revenue Chart - Full Width */}
                <ListCard
                    data-tour="dashboard-chart"
                    title={t("dashboard.revenueTrend")}
                    subtitle={t("dashboard.revenueTrendHint")}
                    icon={IconChartBar}
                    emptyMessage={t("dashboard.noRevenue")}
                >
                    {chartData.length > 0 && (
                        <div className="h-72">
                            <canvas ref={chartRef} />
                        </div>
                    )}
                </ListCard>

                {/* 4-Column Bottom Widgets */}
                <div
                    data-tour="dashboard-widgets"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                >
                    <ListCard
                        title={t("dashboard.activeShifts")}
                        subtitle={t("dashboard.activeShiftsHint")}
                        icon={IconWallet}
                        emptyMessage={t("dashboard.noActiveShifts")}
                    >
                        {activeShifts.length > 0 && (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {activeShifts.map((shift) => (
                                    <div
                                        key={shift.id}
                                        className="py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {shift.user?.name || "-"}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t("dashboard.shiftTransactions", { count: shift.transactions_count })}
                                                </p>
                                            </div>
                                            <span className="text-xs font-medium text-success-600 dark:text-success-400">
                                                {formatCurrency(shift.expected_cash)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ListCard>

                    {/* Top Products */}
                    <ListCard
                        title={t("dashboard.topProducts")}
                        subtitle={t("dashboard.bestSeller")}
                        icon={IconBox}
                        emptyMessage={t("common.labels.noDataYet")}
                    >
                        {topProducts.length > 0 && (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {topProducts.slice(0, 3).map((product, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-start gap-3">
                                            <span className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 text-sm font-semibold flex items-center justify-center">
                                                {index + 1}
                                            </span>
                                            <div className="space-y-1">
                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                                                    {product.name}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    SKU: {product.sku || "-"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-base font-semibold text-primary-600 dark:text-primary-400 leading-tight">
                                                {product.qty}x
                                            </p>
                                            <p className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("dashboard.sold")}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ListCard>

                    {/* Slow Moving Products */}
                    <ListCard
                        title={t("dashboard.slowMoving")}
                        subtitle={t("dashboard.slowMovingHint")}
                        icon={IconPackageOff}
                        emptyMessage={t("dashboard.allProductsSelling")}
                    >
                        {slowMovingProducts.length > 0 && (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {slowMovingProducts.map((product, index) => (
                                    <li
                                        key={index}
                                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-semibold flex items-center justify-center">
                                                {index + 1}
                                            </span>
                                            <span className="text-sm text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                                                {product.name}
                                            </span>
                                        </div>
                                        <span className="text-xs text-warning-500 font-semibold">
                                            {product.stock} pcs
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </ListCard>

                    {/* Top Customers */}
                    <ListCard
                        title={t("dashboard.topCustomers")}
                        subtitle={t("dashboard.topSpender")}
                        icon={IconUsers}
                        emptyMessage={t("common.labels.noDataYet")}
                    >
                        {topCustomers.length > 0 && (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {topCustomers
                                    .slice(0, 5)
                                    .map((customer, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-semibold flex items-center justify-center">
                                                    {index + 1}
                                                </span>
                                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                                    {customer.name}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500 font-semibold">
                                                {customer.orders}x
                                            </span>
                                        </li>
                                    ))}
                            </ul>
                        )}
                    </ListCard>

                    {/* Top Locations */}
                    <ListCard
                        title={t("dashboard.topLocations")}
                        subtitle={t("dashboard.topLocationsHint")}
                        icon={IconMapPin}
                        emptyMessage={t("common.labels.noDataYet")}
                    >
                        {topLocations.length > 0 && (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {topLocations.map((loc, index) => (
                                    <li
                                        key={index}
                                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 text-sm font-semibold flex items-center justify-center">
                                                {index + 1}
                                            </span>
                                            <span className="text-sm text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                                                {loc.name}
                                            </span>
                                        </div>
                                        <span className="text-xs text-slate-500 font-semibold">
                                            {loc.orders}x
                                            </span>
                                        </li>
                                    ))}
                            </ul>
                        )}
                    </ListCard>
                </div>

                {/* Recent Transactions */}
                <ListCard
                    data-tour="dashboard-recent"
                    title={t("dashboard.recentTransactions")}
                    subtitle={t("dashboard.recentTransactionsHint")}
                    icon={IconReceipt}
                    emptyMessage={t("dashboard.noTransactions")}
                >
                    {recentTransactions.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {recentTransactions.map((trx, index) => (
                                <div
                                    key={index}
                                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                                >
                                    <div>
                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            {trx.invoice}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {trx.date} • {trx.customer}
                                        </p>
                                    </div>
                                    <p className="text-sm font-bold text-primary-600 dark:text-primary-400">
                                        {formatCurrency(trx.total)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </ListCard>

                {/* Low Stock Highlight */}
                <ListCard
                    data-tour="dashboard-lowstock"
                    title={t("dashboard.lowStock")}
                    subtitle={t("dashboard.lowStockHint")}
                    icon={IconAlertTriangle}
                    emptyMessage={t("dashboard.stockSafe")}
                >
                    {lowStockProducts.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {lowStockProducts.map((product, index) => (
                                <div
                                    key={index}
                                    className="flex items-center justify-between p-3 rounded-xl bg-danger-50 dark:bg-danger-900/20 border border-danger-100 dark:border-danger-800"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-7 h-7 rounded-full bg-danger-100 dark:bg-danger-900/40 text-danger-700 dark:text-danger-300 text-sm font-semibold flex items-center justify-center">
                                            {index + 1}
                                        </span>
                                        <span className="text-sm font-semibold text-danger-800 dark:text-danger-200 truncate max-w-[140px]">
                                            {product.name}
                                        </span>
                                    </div>
                                    <span className="text-xs font-semibold text-danger-700 dark:text-danger-200">
                                        {product.stock} pcs
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </ListCard>
            </div>
        </>
    );
}

Dashboard.layout = (page) => <DashboardLayout children={page} />;
