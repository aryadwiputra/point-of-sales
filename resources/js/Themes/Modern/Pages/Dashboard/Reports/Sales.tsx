import { useEffect, useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/format';
import {
    IconCoin,
    IconDatabaseOff,
    IconDiscount2,
    IconFilter,
    IconReceipt2,
    IconSearch,
    IconShoppingBag,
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

const defaultFilterState = {
    start_date: '',
    end_date: '',
    invoice: '',
    cashier_id: '',
    customer_id: '',
    warehouse_id: '',
};

const castFilterString = (value) =>
    typeof value === 'number' ? String(value) : value ?? '';

const Sales = ({ transactions, summary, filters, cashiers, customers }) => {
    const { t } = useTranslation();
    const [showFilters, setShowFilters] = useState(false);
    const [filterData, setFilterData] = useState({
        ...defaultFilterState,
        start_date: castFilterString(filters?.start_date),
        end_date: castFilterString(filters?.end_date),
        invoice: castFilterString(filters?.invoice),
        cashier_id: castFilterString(filters?.cashier_id),
        customer_id: castFilterString(filters?.customer_id),
        warehouse_id: castFilterString(filters?.warehouse_id),
    });

    const cashierFromFilters = useMemo(
        () =>
            cashiers.find(
                (c) => castFilterString(c.id) === filterData.cashier_id
            ) ?? null,
        [cashiers, filterData.cashier_id]
    );

    const customerFromFilters = useMemo(
        () =>
            customers.find(
                (c) => castFilterString(c.id) === filterData.customer_id
            ) ?? null,
        [customers, filterData.customer_id]
    );

    const [selectedCashier, setSelectedCashier] = useState(cashierFromFilters);
    const [selectedCustomer, setSelectedCustomer] =
        useState(customerFromFilters);

    useEffect(
        () => setSelectedCashier(cashierFromFilters),
        [cashierFromFilters]
    );
    useEffect(
        () => setSelectedCustomer(customerFromFilters),
        [customerFromFilters]
    );
    useEffect(() => {
        setFilterData({
            ...defaultFilterState,
            start_date: castFilterString(filters?.start_date),
            end_date: castFilterString(filters?.end_date),
            invoice: castFilterString(filters?.invoice),
            cashier_id: castFilterString(filters?.cashier_id),
            customer_id: castFilterString(filters?.customer_id),
        });
    }, [filters]);

    const handleChange = (field, value) =>
        setFilterData((prev) => ({ ...prev, [field]: value }));
    const handleSelectCashier = (value) => {
        setSelectedCashier(value);
        handleChange('cashier_id', value ? String(value.id) : '');
    };
    const handleSelectCustomer = (value) => {
        setSelectedCustomer(value);
        handleChange('customer_id', value ? String(value.id) : '');
    };

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(route('reports.sales.index'), filterData, {
            preserveScroll: true,
            preserveState: true,
        });
        setShowFilters(false);
    };

    const resetFilters = () => {
        setFilterData(defaultFilterState);
        setSelectedCashier(null);
        setSelectedCustomer(null);
        router.get(route('reports.sales.index'), defaultFilterState, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    };

    const rows = transactions?.data ?? [];
    const paginationLinks = transactions?.links ?? [];
    const currentPage = transactions?.current_page ?? 1;
    const perPage = transactions?.per_page
        ? Number(transactions?.per_page)
        : rows.length || 1;

    const hasActiveFilters =
        filterData.invoice ||
        filterData.start_date ||
        filterData.end_date ||
        filterData.cashier_id ||
        filterData.customer_id ||
        filterData.warehouse_id;

    const safeSummary = {
        orders_count: summary?.orders_count ?? 0,
        revenue_total: summary?.revenue_total ?? 0,
        discount_total: summary?.discount_total ?? 0,
        items_sold: summary?.items_sold ?? 0,
        profit_total: summary?.profit_total ?? 0,
        average_order: summary?.average_order ?? 0,
    };

    const summaryCards = [
        {
            title: t('reports.sales.netRevenue'),
            value: formatCurrency(safeSummary.revenue_total),
            description: t('reports.sales.afterDiscount'),
            icon: <IconReceipt2 />,
            gradient: 'from-[var(--m-accent)] to-[var(--m-accent-text)]',
        },
        {
            title: t('reports.sales.totalProfit'),
            value: formatCurrency(safeSummary.profit_total),
            description: t('reports.sales.averageOrder', {
                value: formatCurrency(safeSummary.average_order),
            }),
            icon: <IconCoin />,
            gradient: 'from-[var(--m-success)] to-emerald-700',
        },
        {
            title: t('reports.sales.itemsSold'),
            value: formatNumber(safeSummary.items_sold),
            description: t('reports.sales.ordersCount', {
                count: safeSummary.orders_count,
            }),
            icon: <IconShoppingBag />,
            gradient: 'from-cyan-500 to-cyan-700',
        },
        {
            title: t('reports.sales.discountGiven'),
            value: formatCurrency(safeSummary.discount_total),
            description: t('reports.sales.promoAccumulated'),
            icon: <IconDiscount2 />,
            gradient: 'from-[var(--m-warning)] to-amber-600',
        },
    ];

    return (
        <>
            <Head title={t('reports.sales.title')} />

            <div className="space-y-6">
                <div data-tour="reports-header">
                    <PageHeader
                        title={t('reports.sales.title')}
                        description={t('reports.sales.subtitle')}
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
                                    onChange={handleSelectCashier}
                                    displayValue={(option) => option?.name ?? ''}
                                    getKey={(option) => option.id}
                                    placeholder={t('reports.allCashiers')}
                                />
                                <Combobox
                                    label={t('customers.title')}
                                    options={customers}
                                    value={selectedCustomer}
                                    onChange={handleSelectCustomer}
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
                        <Card bodyClassName="!p-0">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('common.labels.no')}</Table.Th>
                                        <Table.Th>{t('common.labels.invoice')}</Table.Th>
                                        <Table.Th>{t('common.labels.date')}</Table.Th>
                                        <Table.Th>{t('customers.title')}</Table.Th>
                                        <Table.Th>{t('common.labels.cashier')}</Table.Th>
                                        <Table.Th className="text-center">{t('common.labels.item')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.total')}</Table.Th>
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
                                            <Table.Td>{trx.customer?.name ?? '-'}</Table.Td>
                                            <Table.Td>{trx.cashier?.name ?? '-'}</Table.Td>
                                            <Table.Td className="text-center">
                                                <span className="rounded-full bg-[var(--m-accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--m-accent-text)]">
                                                    {trx.total_items ?? 0}
                                                </span>
                                            </Table.Td>
                                            <Table.Td className="text-right font-semibold text-[var(--m-text)]">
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
                ) : (
                    <Card>
                        <EmptyState
                            icon={IconDatabaseOff}
                            title={t('common.labels.noDataTitle')}
                            description={t('reports.noTransactionsFilter')}
                        />
                    </Card>
                )}

                {paginationLinks.length > 3 && <Pagination links={paginationLinks} />}
            </div>
        </>
    );
};

Sales.layout = (page) => <DashboardLayout children={page} />;

export default Sales;
