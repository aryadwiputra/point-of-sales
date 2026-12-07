import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button from "@/Components/UI/Button";
import InsightsFilters from "@/Components/Reports/InsightsFilters";
import InsightsSummary from "@/Components/Reports/InsightsSummary";
import InsightsCustomerSummary from "@/Components/Reports/InsightsCustomerSummary";
import InsightsCharts from "@/Components/Reports/InsightsCharts";
import InsightsTables from "@/Components/Reports/InsightsTables";
import InsightsRepeatCustomers from "@/Components/Reports/InsightsRepeatCustomers";
import InsightsStockCoverage from "@/Components/Reports/InsightsStockCoverage";
import InsightsPromoMonitor from "@/Components/Reports/InsightsPromoMonitor";
import InsightsLoyalty from "@/Components/Reports/InsightsLoyalty";
import InsightsCrm from "@/Components/Reports/InsightsCrm";
import { Head, router } from "@inertiajs/react";
import { useEffect, useState } from "react";
import { IconFilter } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

const defaultFilters = {
    start_date: "",
    end_date: "",
    cashier_id: "",
    customer_id: "",
    category_id: "",
};

export default function Insights({
    filters,
    cashiers,
    customers,
    categories,
    summary,
    salesByHour,
    salesByDay,
    topSellingProducts,
    lowPerformingProducts,
    marginByProduct,
    marginByCategory,
    cashierPerformance,
    repeatCustomerMetrics,
    stockCoverage,
    promoMonitor,
    loyaltyPerformance,
    crmOperations,
}) {
    const { t } = useTranslation();
    const [showFilters, setShowFilters] = useState(false);
    const [filterData, setFilterData] = useState({
        ...defaultFilters,
        ...filters,
    });

    const [selectedCashier, setSelectedCashier] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);

    useEffect(() => {
        setFilterData({
            ...defaultFilters,
            ...filters,
        });
        setSelectedCashier(
            cashiers.find((item) => String(item.id) === String(filters.cashier_id || "")) || null
        );
        setSelectedCustomer(
            customers.find((item) => String(item.id) === String(filters.customer_id || "")) || null
        );
        setSelectedCategory(
            categories.find((item) => String(item.id) === String(filters.category_id || "")) || null
        );
    }, [filters, cashiers, customers, categories]);

    const hasActiveFilters =
        filterData.start_date ||
        filterData.end_date ||
        filterData.cashier_id ||
        filterData.customer_id ||
        filterData.category_id;

    const handleChange = (field, value) =>
        setFilterData((prev) => ({ ...prev, [field]: value }));

    const applyFilters = (event) => {
        event.preventDefault();
        router.get(route("reports.insights.index"), filterData, {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        setSelectedCategory(null);
        router.get(route("reports.insights.index"), defaultFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const repeatSummary = repeatCustomerMetrics?.summary || {};
    const stockCoverageSummary = stockCoverage?.summary || {};

    return (
        <>
            <Head title={t("reports.insights.pageTitle")} />

            <div className="space-y-6">
                <div data-tour="reports-header">
                    <PageHeader
                        title={t("reports.insights.pageTitle")}
                        description={t("reports.insights.subtitle")}
                        actions={
                            <Button
                                variant="secondary"
                                onClick={() => setShowFilters((value) => !value)}
                                className={
                                    showFilters || hasActiveFilters
                                        ? "border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-400"
                                        : ""
                                }
                            >
                                <IconFilter size={18} />{t("common.buttons.filter")}</Button>
                        }
                    />
                </div>

                <InsightsSummary
                    summary={summary}
                    cashierPerformance={cashierPerformance}
                />

                <InsightsFilters
                    showFilters={showFilters}
                    filterData={filterData}
                    cashiers={cashiers}
                    customers={customers}
                    categories={categories}
                    selectedCashier={selectedCashier}
                    selectedCustomer={selectedCustomer}
                    selectedCategory={selectedCategory}
                    setSelectedCashier={setSelectedCashier}
                    setSelectedCustomer={setSelectedCustomer}
                    setSelectedCategory={setSelectedCategory}
                    handleChange={handleChange}
                    applyFilters={applyFilters}
                    resetFilters={resetFilters}
                    hasActiveFilters={hasActiveFilters}
                />

                <InsightsCharts
                    salesByHour={salesByHour}
                    salesByDay={salesByDay}
                />

                <InsightsCustomerSummary
                    repeatSummary={repeatSummary}
                    stockCoverageSummary={stockCoverageSummary}
                />

                <InsightsTables
                    topSellingProducts={topSellingProducts}
                    lowPerformingProducts={lowPerformingProducts}
                    marginByProduct={marginByProduct}
                    marginByCategory={marginByCategory}
                    cashierPerformance={cashierPerformance}
                />

                <InsightsRepeatCustomers
                    repeatCustomerMetrics={repeatCustomerMetrics}
                />

                <InsightsStockCoverage stockCoverage={stockCoverage} />

                <div className="grid gap-6 xl:grid-cols-2">
                    <InsightsPromoMonitor promoMonitor={promoMonitor} />
                    <InsightsLoyalty loyaltyPerformance={loyaltyPerformance} />
                </div>

                <InsightsCrm crmOperations={crmOperations} />
            </div>
        </>
    );
}

Insights.layout = (page) => <DashboardLayout children={page} />;