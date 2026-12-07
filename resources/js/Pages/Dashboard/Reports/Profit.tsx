import { useEffect, useState } from "react";
import { Head, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { IconButton } from "@/Components/UI/Button";
import Combobox from "@/Components/UI/Combobox";
import EmptyState from "@/Components/UI/EmptyState";
import SummaryCard from "@/Components/Reports/SummaryCard";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import { formatCurrency, formatDate } from "@/Utils/format";
import {
    IconCoin,
    IconDatabaseOff,
    IconPercentage,
    IconReceipt,
    IconTrendingUp,
    IconFilter,
    IconX,
    IconSearch,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

const defaultFilters = {
    start_date: "",
    end_date: "",
    invoice: "",
    cashier_id: "",
    customer_id: "",
};

const ProfitReport = ({
    transactions,
    summary,
    filters,
    cashiers,
    customers,
}) => {
    const { t } = useTranslation();
    const [showFilters, setShowFilters] = useState(false);
    const [filterData, setFilterData] = useState({
        ...defaultFilters,
        ...filters,
    });
    const [selectedCashier, setSelectedCashier] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    useEffect(() => {
        setFilterData({ ...defaultFilters, ...filters });
        setSelectedCashier(
            cashiers.find((c) => String(c.id) === filters.cashier_id) || null
        );
        setSelectedCustomer(
            customers.find((c) => String(c.id) === filters.customer_id) || null
        );
    }, [filters, cashiers, customers]);

    const handleChange = (field, value) =>
        setFilterData((prev) => ({ ...prev, [field]: value }));

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route("reports.profits.index"), filterData, {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        router.get(route("reports.profits.index"), defaultFilters, {
            replace: true,
            preserveScroll: true,
        });
    };

    const rows = transactions?.data ?? [];
    const links = transactions?.links ?? [];
    const currentPage = transactions?.current_page ?? 1;
    const perPage = transactions?.per_page
        ? Number(transactions?.per_page)
        : rows.length || 1;

    const hasActiveFilters =
        filterData.invoice ||
        filterData.start_date ||
        filterData.end_date ||
        filterData.cashier_id ||
        filterData.customer_id;

    const stats = {
        profit_total: summary?.profit_total ?? 0,
        average_profit: summary?.average_profit ?? 0,
        orders_count: summary?.orders_count ?? 0,
        margin: summary?.margin ?? 0,
        best_invoice: summary?.best_invoice ?? "-",
        best_profit: summary?.best_profit ?? 0,
    };

    const summaryCards = [
        {
            title: t("reports.sales.totalProfit"),
            value: formatCurrency(stats.profit_total),
            description: t("reports.profit.accumulatedNet"),
            icon: <IconCoin />,
            gradient: "from-success-500 to-success-700",
        },
        {
            title: t("reports.profit.averageProfit"),
            value: formatCurrency(stats.average_profit),
            description: t("reports.sales.ordersCount", {
                count: stats.orders_count,
            }),
            icon: <IconTrendingUp />,
            gradient: "from-primary-500 to-primary-700",
        },
        {
            title: t("reports.profit.grossMargin"),
            value: `${stats.margin}%`,
            description: t("reports.profit.profitVsSales"),
            icon: <IconPercentage />,
            gradient: "from-warning-500 to-warning-600",
        },
        {
            title: t("reports.profit.bestTransaction"),
            value: stats.best_invoice,
            description: formatCurrency(stats.best_profit),
            icon: <IconReceipt />,
            gradient: "from-accent-500 to-accent-700",
        },
    ];

    return (
        <>
            <Head title={t("reports.profit.title")} />

            <div className="space-y-6">
                {/* Header */}
                <div data-tour="reports-header">
                    <PageHeader
                        title={t("reports.profit.title")}
                        description={t("reports.profit.subtitle")}
                        actions={
                            <Button
                                variant="secondary"
                                onClick={() => setShowFilters(!showFilters)}
                                className={
                                    showFilters || hasActiveFilters
                                        ? "border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-800 dark:bg-primary-950/50 dark:text-primary-400"
                                        : ""
                                }
                            >
                                <IconFilter size={18} />
                                <span>{t("common.buttons.filter")}</span>
                                {hasActiveFilters && (
                                    <span className="w-2 h-2 rounded-full bg-primary-500"></span>
                                )}
                            </Button>
                        }
                    />
                </div>

                {/* Summary Cards */}
                <div data-tour="reports-summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <SummaryCard key={card.title} {...card} watermark />
                    ))}
                </div>

                {/* Filters */}
                {showFilters && (
                    <div
                        data-tour="reports-filters"
                        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-slide-up"
                    >
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                                <Field label={t("reports.sales.startDate")}>
                                    <DateInput
                                        
                                        value={filterData.start_date}
                                        onChange={(e) =>
                                            handleChange(
                                                "start_date",
                                                e.target.value
                                            )
                                        }
                                        className="h-11"
                                    />
                                </Field>
                                <Field label={t("reports.sales.endDate")}>
                                    <DateInput
                                        
                                        value={filterData.end_date}
                                        onChange={(e) =>
                                            handleChange(
                                                "end_date",
                                                e.target.value
                                            )
                                        }
                                        className="h-11"
                                    />
                                </Field>
                                <Field label={t("common.labels.invoice")}>
                                    <Input
                                        type="text"
                                        placeholder={t("reports.invoicePlaceholder")}
                                        value={filterData.invoice}
                                        onChange={(e) =>
                                            handleChange(
                                                "invoice",
                                                e.target.value
                                            )
                                        }
                                        className="h-11"
                                    />
                                </Field>
                                <Combobox
                                    label={t("common.labels.cashier")}
                                    options={cashiers}
                                    value={selectedCashier}
                                    onChange={(v) => {
                                        setSelectedCashier(v);
                                        handleChange(
                                            "cashier_id",
                                            v ? String(v.id) : ""
                                        );
                                    }}
                                    displayValue={(option) => option?.name ?? ""}
                                    getKey={(option) => option.id}
                                    placeholder={t("reports.allCashiers")}
                                />
                                <Combobox
                                    label={t("customers.title")}
                                    options={customers}
                                    value={selectedCustomer}
                                    onChange={(v) => {
                                        setSelectedCustomer(v);
                                        handleChange(
                                            "customer_id",
                                            v ? String(v.id) : ""
                                        );
                                    }}
                                    displayValue={(option) => option?.name ?? ""}
                                    getKey={(option) => option.id}
                                    placeholder={t("reports.allCustomers")}
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                                {hasActiveFilters && (
                                    <IconButton
                                        label={t("reports.resetFilter")}
                                        variant="secondary"
                                        onClick={resetFilters}
                                    >
                                        <IconX size={18} />
                                    </IconButton>
                                )}
                                <Button type="submit">
                                    <IconSearch size={18} />{t("common.buttons.apply")}</Button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Table & Mobile Cards */}
                {rows.length > 0 ? (
                    <div data-tour="reports-table">
                        <div className="hidden sm:block">
                            <Table.Card className="border-0 shadow-none sm:border sm:shadow-sm">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("common.labels.no")}</Table.Th>
                                        <Table.Th>{t("common.labels.invoice")}</Table.Th>
                                        <Table.Th>{t("common.labels.date")}</Table.Th>
                                        <Table.Th>{t("common.labels.cashier")}</Table.Th>
                                        <Table.Th>{t("customers.title")}</Table.Th>
                                        <Table.Th className="text-center">{t("common.labels.item")}</Table.Th>
                                        <Table.Th className="text-right">{t("reports.salesAmount")}</Table.Th>
                                        <Table.Th className="text-right">{t("reports.profitAmount")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {rows.map((trx, i) => (
                                        <Table.Tr key={trx.id}>
                                            <Table.Td>
                                                {i +
                                                    1 +
                                                    (currentPage - 1) * perPage}
                                            </Table.Td>
                                            <Table.Td className="font-semibold text-slate-900 dark:text-white">
                                                {trx.invoice}
                                            </Table.Td>
                                            <Table.Td>{formatDate(trx.created_at)}</Table.Td>
                                            <Table.Td>{trx.cashier?.name ?? "-"}</Table.Td>
                                            <Table.Td>{trx.customer?.name ?? "-"}</Table.Td>
                                            <Table.Td className="text-center">
                                                <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-400 rounded-full">
                                                    {trx.total_items ?? 0}
                                                </span>
                                            </Table.Td>
                                            <Table.Td className="text-right text-slate-900 dark:text-white">
                                                {formatCurrency(
                                                    trx.grand_total ?? 0
                                                )}
                                            </Table.Td>
                                            <Table.Td className="text-right font-semibold text-success-600 dark:text-success-400">
                                                {formatCurrency(
                                                    trx.total_profit ?? 0
                                                )}
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                            </Table.Card>
                        </div>

                        {/* Mobile Cards */}
                        <div className="sm:hidden flex flex-col gap-3 px-1">
                            {rows.map((trx, i) => (
                                <div
                                    key={trx.id}
                                    className="p-4 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                No {i + 1 + (currentPage - 1) * perPage}
                                            </p>
                                            <p className="text-base font-semibold text-slate-900 dark:text-white">
                                                {trx.invoice}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {formatDate(trx.created_at)}
                                            </p>
                                        </div>
                                        <div className="text-right space-y-1">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {formatCurrency(trx.grand_total ?? 0)}
                                            </p>
                                            <p className="text-xs text-success-600 dark:text-success-400 font-semibold">
                                                Profit {formatCurrency(trx.total_profit ?? 0)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300">
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{t("common.labels.cashier")}</p>
                                            <p className="font-medium">{trx.cashier?.name ?? "-"}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{t("customers.title")}</p>
                                            <p className="font-medium">{trx.customer?.name ?? "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{t("common.labels.item")}</p>
                                            <p className="font-medium">
                                                {trx.total_items ?? 0}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <EmptyState
                            icon={IconDatabaseOff}
                            title={t("common.labels.noDataTitle")}
                            description={t("reports.noTransactionsFilter")}
                        />
                    </div>
                )}

                {links.length > 3 && <Pagination links={links} />}
            </div>
        </>
    );
};

ProfitReport.layout = (page) => <DashboardLayout children={page} />;

export default ProfitReport;
