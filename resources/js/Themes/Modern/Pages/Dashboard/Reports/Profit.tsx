import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatDate } from '@/Utils/format';
import {
    IconCoin,
    IconDatabaseOff,
    IconFilter,
    IconPercentage,
    IconReceipt,
    IconSearch,
    IconTrendingUp,
    IconX,
} from '@tabler/icons-react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import Combobox from '@/Themes/Modern/Components/UI/Combobox';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import SummaryCard from '@/Themes/Modern/Components/Reports/SummaryCard';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';

const defaultFilters = {
    start_date: '',
    end_date: '',
    invoice: '',
    cashier_id: '',
    customer_id: '',
};

const ProfitReport = ({ transactions, summary, filters, cashiers, customers }) => {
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
        router.get(route('reports.profits.index'), filterData, {
            preserveState: true,
            preserveScroll: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilters);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        router.get(route('reports.profits.index'), defaultFilters, {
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
        best_invoice: summary?.best_invoice ?? '-',
        best_profit: summary?.best_profit ?? 0,
    };

    const summaryCards = [
        {
            title: t('reports.sales.totalProfit'),
            value: formatCurrency(stats.profit_total),
            description: t('reports.profit.accumulatedNet'),
            icon: <IconCoin />,
            gradient: 'from-[var(--m-success)] to-emerald-700',
        },
        {
            title: t('reports.profit.averageProfit'),
            value: formatCurrency(stats.average_profit),
            description: t('reports.sales.ordersCount', {
                count: stats.orders_count,
            }),
            icon: <IconTrendingUp />,
            gradient: 'from-[var(--m-accent)] to-[var(--m-accent-text)]',
        },
        {
            title: t('reports.profit.grossMargin'),
            value: `${stats.margin}%`,
            description: t('reports.profit.profitVsSales'),
            icon: <IconPercentage />,
            gradient: 'from-[var(--m-warning)] to-amber-600',
        },
        {
            title: t('reports.profit.bestTransaction'),
            value: stats.best_invoice,
            description: formatCurrency(stats.best_profit),
            icon: <IconReceipt />,
            gradient: 'from-cyan-500 to-cyan-700',
        },
    ];

    return (
        <>
            <Head title={t('reports.profit.title')} />

            <div className="space-y-6">
                <div data-tour="reports-header">
                    <PageHeader
                        title={t('reports.profit.title')}
                        description={t('reports.profit.subtitle')}
                        actions={
                            <Button
                                variant="secondary"
                                onClick={() => setShowFilters(!showFilters)}
                            >
                                <IconFilter size={18} />
                                <span>{t('common.buttons.filter')}</span>
                                {hasActiveFilters && (
                                    <span className="h-2 w-2 rounded-full bg-[var(--m-accent)]"></span>
                                )}
                            </Button>
                        }
                    />
                </div>

                <div data-tour="reports-summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <SummaryCard key={card.title} {...card} watermark />
                    ))}
                </div>

                {showFilters && (
                    <div
                        data-tour="reports-filters"
                        className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-5"
                    >
                        <form onSubmit={applyFilters}>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                                <Field label={t('reports.sales.startDate')}>
                                    <DateInput
                                        value={filterData.start_date}
                                        onChange={(e) =>
                                            handleChange(
                                                'start_date',
                                                e.target.value
                                            )
                                        }
                                    />
                                </Field>
                                <Field label={t('reports.sales.endDate')}>
                                    <DateInput
                                        value={filterData.end_date}
                                        onChange={(e) =>
                                            handleChange(
                                                'end_date',
                                                e.target.value
                                            )
                                        }
                                    />
                                </Field>
                                <Field label={t('common.labels.invoice')}>
                                    <Input
                                        type="text"
                                        placeholder={t('reports.invoicePlaceholder')}
                                        value={filterData.invoice}
                                        onChange={(e) =>
                                            handleChange(
                                                'invoice',
                                                e.target.value
                                            )
                                        }
                                    />
                                </Field>
                                <Combobox
                                    label={t('common.labels.cashier')}
                                    options={cashiers}
                                    value={selectedCashier}
                                    onChange={(v) => {
                                        setSelectedCashier(v);
                                        handleChange(
                                            'cashier_id',
                                            v ? String(v.id) : ''
                                        );
                                    }}
                                    displayValue={(option) => option?.name ?? ''}
                                    getKey={(option) => option.id}
                                    placeholder={t('reports.allCashiers')}
                                />
                                <Combobox
                                    label={t('customers.title')}
                                    options={customers}
                                    value={selectedCustomer}
                                    onChange={(v) => {
                                        setSelectedCustomer(v);
                                        handleChange(
                                            'customer_id',
                                            v ? String(v.id) : ''
                                        );
                                    }}
                                    displayValue={(option) => option?.name ?? ''}
                                    getKey={(option) => option.id}
                                    placeholder={t('reports.allCustomers')}
                                />
                            </div>
                            <div className="mt-4 flex justify-end gap-2">
                                {hasActiveFilters && (
                                    <IconButton
                                        label={t('reports.resetFilter')}
                                        variant="secondary"
                                        onClick={resetFilters}
                                    >
                                        <IconX size={18} />
                                    </IconButton>
                                )}
                                <Button type="submit">
                                    <IconSearch size={18} />{t('common.buttons.apply')}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {rows.length > 0 ? (
                    <div data-tour="reports-table">
                        <div className="hidden sm:block">
                            <Card bodyClassName="!p-0">
                                <Table>
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>{t('common.labels.no')}</Table.Th>
                                            <Table.Th>{t('common.labels.invoice')}</Table.Th>
                                            <Table.Th>{t('common.labels.date')}</Table.Th>
                                            <Table.Th>{t('common.labels.cashier')}</Table.Th>
                                            <Table.Th>{t('customers.title')}</Table.Th>
                                            <Table.Th className="text-center">{t('common.labels.item')}</Table.Th>
                                            <Table.Th className="text-right">{t('reports.salesAmount')}</Table.Th>
                                            <Table.Th className="text-right">{t('reports.profitAmount')}</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {rows.map((trx, i) => (
                                            <Table.Tr key={trx.id}>
                                                <Table.Td>
                                                    {i + 1 + (currentPage - 1) * perPage}
                                                </Table.Td>
                                                <Table.Td className="font-semibold text-[var(--m-text)]">
                                                    {trx.invoice}
                                                </Table.Td>
                                                <Table.Td>{formatDate(trx.created_at)}</Table.Td>
                                                <Table.Td>{trx.cashier?.name ?? '-'}</Table.Td>
                                                <Table.Td>{trx.customer?.name ?? '-'}</Table.Td>
                                                <Table.Td className="text-center">
                                                    <span className="rounded-full bg-[var(--m-accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--m-accent-text)]">
                                                        {trx.total_items ?? 0}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td className="text-right text-[var(--m-text)]">
                                                    {formatCurrency(trx.grand_total ?? 0)}
                                                </Table.Td>
                                                <Table.Td className="text-right font-semibold text-[var(--m-success)]">
                                                    {formatCurrency(trx.total_profit ?? 0)}
                                                </Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Card>
                        </div>

                        <div className="sm:hidden flex flex-col gap-3 px-1">
                            {rows.map((trx, i) => (
                                <div
                                    key={trx.id}
                                    className="space-y-3 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-sm"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <p className="text-xs text-[var(--m-muted)]">
                                                No {i + 1 + (currentPage - 1) * perPage}
                                            </p>
                                            <p className="text-base font-semibold text-[var(--m-text)]">
                                                {trx.invoice}
                                            </p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {formatDate(trx.created_at)}
                                            </p>
                                        </div>
                                        <div className="space-y-1 text-right">
                                            <p className="text-sm font-semibold text-[var(--m-text)]">
                                                {formatCurrency(trx.grand_total ?? 0)}
                                            </p>
                                            <p className="text-xs font-semibold text-[var(--m-success)]">
                                                Profit {formatCurrency(trx.total_profit ?? 0)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                        <div>
                                            <p className="text-xs text-[var(--m-muted)]">{t('common.labels.cashier')}</p>
                                            <p className="font-medium">{trx.cashier?.name ?? '-'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-[var(--m-muted)]">{t('customers.title')}</p>
                                            <p className="font-medium">{trx.customer?.name ?? '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-[var(--m-muted)]">{t('common.labels.item')}</p>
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
                    <Card>
                        <EmptyState
                            icon={IconDatabaseOff}
                            title={t('common.labels.noDataTitle')}
                            description={t('reports.noTransactionsFilter')}
                        />
                    </Card>
                )}

                {links.length > 3 && <Pagination links={links} />}
            </div>
        </>
    );
};

ProfitReport.layout = (page) => <DashboardLayout children={page} />;

export default ProfitReport;
