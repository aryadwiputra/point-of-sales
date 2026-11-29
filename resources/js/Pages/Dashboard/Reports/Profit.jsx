import React, { useEffect, useState } from "react";
import { Head, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { IconButton } from "@/Components/UI/Button";
import Combobox from "@/Components/UI/Combobox";
import EmptyState from "@/Components/UI/EmptyState";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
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

// Summary Card with gradient
const SummaryCard = ({ title, value, description, icon, gradient }) => (
    <div
        className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${gradient} text-white shadow-lg`}
    >
        <div className="absolute top-0 right-0 w-24 h-24 opacity-20">
            {React.cloneElement(icon, {
                size: 96,
                strokeWidth: 0.5,
                className: "transform translate-x-4 -translate-y-4",
            })}
        </div>
        <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
                <div className="p-2 rounded-xl bg-white/20">
                    {React.cloneElement(icon, { size: 18 })}
                </div>
                <span className="text-sm font-medium opacity-90">{title}</span>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm opacity-80 mt-1">{description}</p>
        </div>
    </div>
);

const defaultFilters = {
    start_date: "",
    end_date: "",
    invoice: "",
    cashier_id: "",
    customer_id: "",
};

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(value);

const ProfitReport = ({
    transactions,
    summary,
    filters,
    cashiers,
    customers,
}) => {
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
            title: "Total Profit",
            value: formatCurrency(stats.profit_total),
            description: "Akumulasi bersih",
            icon: <IconCoin />,
            gradient: "from-success-500 to-success-700",
        },
        {
            title: "Rata-rata Profit",
            value: formatCurrency(stats.average_profit),
            description: `${stats.orders_count} transaksi`,
            icon: <IconTrendingUp />,
            gradient: "from-primary-500 to-primary-700",
        },
        {
            title: "Margin Kotor",
            value: `${stats.margin}%`,
            description: "Profit vs penjualan",
            icon: <IconPercentage />,
            gradient: "from-warning-500 to-warning-600",
        },
        {
            title: "Transaksi Terbaik",
            value: stats.best_invoice,
            description: formatCurrency(stats.best_profit),
            icon: <IconReceipt />,
            gradient: "from-accent-500 to-accent-700",
        },
    ];

    return (
        <>
            <Head title="Laporan Keuntungan" />

            <div className="space-y-6">
                {/* Header */}
                <div
                    data-tour="reports-header"
                    className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Laporan Keuntungan</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Analisis profit dan margin
                        </p>
                    </div>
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
                        <span>Filter</span>
                        {hasActiveFilters && (
                            <span className="w-2 h-2 rounded-full bg-primary-500"></span>
                        )}
                    </Button>
                </div>

                {/* Summary Cards */}
                <div data-tour="reports-summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <SummaryCard key={card.title} {...card} />
                    ))}
                </div>

                {/* Filters */}
                {showFilters && (
                    <div
                        data-tour="reports-filters"
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 animate-slide-up"
                    >
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                                <Field label="Tanggal Mulai">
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
                                <Field label="Tanggal Akhir">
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
                                <Field label="Invoice">
                                    <Input
                                        type="text"
                                        placeholder="TRX-..."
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
                                    label="Kasir"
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
                                    placeholder="Semua kasir"
                                />
                                <Combobox
                                    label="Pelanggan"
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
                                    placeholder="Semua pelanggan"
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                                {hasActiveFilters && (
                                    <IconButton
                                        label="Reset filter"
                                        variant="secondary"
                                        onClick={resetFilters}
                                    >
                                        <IconX size={18} />
                                    </IconButton>
                                )}
                                <Button type="submit">
                                    <IconSearch size={18} />
                                    Terapkan
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Table & Mobile Cards */}
                {rows.length > 0 ? (
                    <div
                        data-tour="reports-table"
                        className="bg-transparent border-0 shadow-none rounded-2xl sm:bg-white sm:dark:bg-slate-900 sm:border sm:border-slate-200 sm:dark:border-slate-800 sm:overflow-hidden"
                    >
                        <div className="hidden sm:block">
                            <Table>
                                <Table.Thead>
                                    <tr>
                                        <Table.Th>No</Table.Th>
                                        <Table.Th>Invoice</Table.Th>
                                        <Table.Th>Tanggal</Table.Th>
                                        <Table.Th>Kasir</Table.Th>
                                        <Table.Th>Pelanggan</Table.Th>
                                        <Table.Th className="text-center">Item</Table.Th>
                                        <Table.Th className="text-right">Penjualan</Table.Th>
                                        <Table.Th className="text-right">Profit</Table.Th>
                                    </tr>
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
                                            <Table.Td>{trx.created_at}</Table.Td>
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
                                                {trx.created_at}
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
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Kasir
                                            </p>
                                            <p className="font-medium">{trx.cashier?.name ?? "-"}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Pelanggan
                                            </p>
                                            <p className="font-medium">{trx.customer?.name ?? "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                Item
                                            </p>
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
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <EmptyState
                            icon={IconDatabaseOff}
                            title="Tidak Ada Data"
                            description="Tidak ada transaksi sesuai filter."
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
