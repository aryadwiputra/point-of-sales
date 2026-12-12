import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import type { Paginated } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { IconAlertCircle, IconChartBar } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { formatCurrency, formatDate } from '@/Utils/format';
import { receivableStatus, statusMeta } from '@/Utils/status';
import { useTranslation } from 'react-i18next';

type ModernTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const toneMap: Record<string, ModernTone> = {
    slate: 'neutral',
    primary: 'accent',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    neutral: 'neutral',
    accent: 'accent',
};

const modernTone = (tone: string): ModernTone => toneMap[tone] ?? 'neutral';

export default function ReceivablesIndex({
    receivables,
    filters = {},
}: {
    receivables: Paginated<{
        id: number;
        invoice: string;
        transaction_id?: number | null;
        customer?: { name: string } | null;
        total: number;
        remaining: number;
        status: string;
        due_date?: string | null;
    }>;
    filters?: { invoice?: string; status?: string };
}) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.invoice || '');
    const [status, setStatus] = useState(filters.status || '');
    const [activeTab, setActiveTab] = useState('list');
    const [agingData, setAgingData] = useState(null);
    const [loadingAging, setLoadingAging] = useState(false);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    useEffect(() => {
        if (activeTab !== 'aging' || agingData) return;
        setLoadingAging(true);
        fetch(route('receivables.aging'))
            .then((res) => res.json())
            .then((data) => {
                setAgingData(data);
                setLoadingAging(false);
            })
            .catch(() => {
                setLoadingAging(false);
                toast.error(t('receivables.agingLoadFailed'));
            });
    }, [activeTab, agingData, t]);

    const applyFilter = (event) => {
        event.preventDefault();
        router.get(
            route('receivables.index'),
            { invoice: search, status },
            { preserveScroll: true, preserveState: true },
        );
    };

    const rows = receivables?.data || [];

    return (
        <>
            <Head title={t('receivables.notaBarang')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('receivables.notaBarangReceivable')}
                    description={t('receivables.subtitle')}
                    actions={
                        <>
                            <div className="flex rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-1">
                                <Button
                                    variant={activeTab === 'list' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    onClick={() => setActiveTab('list')}
                                >
                                    {t('receivables.list')}
                                </Button>
                                <Button
                                    variant={activeTab === 'aging' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    onClick={() => setActiveTab('aging')}
                                >
                                    <IconChartBar size={16} aria-hidden="true" />
                                    {t('receivables.aging')}
                                </Button>
                            </div>
                            <Link href={route('transactions.index')} className={buttonStyles()}>
                                {t('receivables.createFromPos')}
                            </Link>
                        </>
                    }
                />

                {activeTab === 'aging' ? (
                    <div className="space-y-6">
                        {loadingAging ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[var(--m-accent)]" />
                            </div>
                        ) : agingData ? (
                            <>
                                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                    <Card bodyClassName="p-5">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[var(--m-muted)]">
                                            {t('receivables.totalReceivable')}
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-[var(--m-text)]">
                                            {formatCurrency(agingData.collection_rate?.total_receivables_amount || 0)}
                                        </p>
                                    </Card>
                                    <Card bodyClassName="p-5">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[var(--m-muted)]">
                                            {t('receivables.alreadyPaid')}
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-[var(--m-success)]">
                                            {formatCurrency(agingData.collection_rate?.total_paid_amount || 0)}
                                        </p>
                                    </Card>
                                    <Card bodyClassName="p-5">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[var(--m-muted)]">
                                            {t('receivables.collectionRate')}
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-[var(--m-accent-text)]">
                                            {agingData.collection_rate?.collection_rate || 0}%
                                        </p>
                                    </Card>
                                    <Card bodyClassName="p-5">
                                        <p className="text-xs font-medium uppercase tracking-wide text-[var(--m-muted)]">
                                            {t('receivables.paidOfTotal')}
                                        </p>
                                        <p className="mt-2 text-2xl font-bold text-[var(--m-text)]">
                                            {agingData.collection_rate?.paid_count || 0} /{' '}
                                            {agingData.collection_rate?.total_count || 0}
                                        </p>
                                    </Card>
                                </div>

                                <div className="grid grid-cols-1 gap-6 md:grid-cols-5">
                                    <Card title={t('receivables.agingReceivable')} className="md:col-span-2">
                                        <div className="space-y-3">
                                            {agingData.aging_summary?.map((bucket) => {
                                                const bucketTones = {
                                                    current: 'success',
                                                    '0-30': 'success',
                                                    '31-60': 'warning',
                                                    '61-90': 'warning',
                                                    '90+': 'danger',
                                                };
                                                const bucketLabels = {
                                                    current: t('receivables.agingNotDue'),
                                                    '0-30': t('receivables.aging1to30'),
                                                    '31-60': t('receivables.aging31to60'),
                                                    '61-90': t('receivables.aging61to90'),
                                                    '90+': t('receivables.aging90plus'),
                                                };

                                                return (
                                                    <div key={bucket.bucket} className="flex items-center justify-between">
                                                        <Badge tone={bucketTones[bucket.bucket] || 'neutral'}>
                                                            {bucketLabels[bucket.bucket] || bucket.bucket}
                                                        </Badge>
                                                        <div className="text-right">
                                                            <p className="text-sm font-bold text-[var(--m-text)]">
                                                                {formatCurrency(bucket.remaining)}
                                                            </p>
                                                            <p className="text-xs text-[var(--m-muted)]">
                                                                {t('receivables.noteCount', { count: bucket.count })}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </Card>

                                    <Card title={t('receivables.topCustomer')} className="md:col-span-3">
                                        <div className="space-y-3">
                                            {agingData.top_customers?.length > 0 ? (
                                                agingData.top_customers.map((customer) => (
                                                    <div
                                                        key={customer.id}
                                                        className="flex items-center justify-between border-b border-[var(--m-border)] py-2 last:border-0"
                                                    >
                                                        <div>
                                                            <p className="font-medium text-[var(--m-text)]">{customer.name}</p>
                                                            <p className="text-xs text-[var(--m-muted)]">{t('receivables.receivable')}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="font-semibold text-[var(--m-warning)]">
                                                                {formatCurrency(customer.remaining)}
                                                            </p>
                                                            <p className="text-xs text-[var(--m-muted)]">
                                                                {t('common.labels.totalColon')} {formatCurrency(customer.total_receivable)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="py-4 text-center text-sm text-[var(--m-muted)]">
                                                    {t('receivables.emptyReceivable')}
                                                </p>
                                            )}
                                        </div>
                                    </Card>
                                </div>
                            </>
                        ) : null}
                    </div>
                ) : (
                    <>
                        <Card bodyClassName="p-4">
                            <form
                                onSubmit={applyFilter}
                                className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
                            >
                                <Field label={t('payables.search')}>
                                    <Input
                                        type="search"
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        placeholder={t('receivables.searchInvoice')}
                                    />
                                </Field>
                                <Field label={t('common.labels.status')}>
                                    <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                                        <option value="">{t('common.labels.allStatus')}</option>
                                        <option value="unpaid">{t('payables.statusUnpaid')}</option>
                                        <option value="partial">{t('payables.statusPartial')}</option>
                                        <option value="paid">{t('payables.statusPaid')}</option>
                                        <option value="overdue">{t('payables.dueDate')}</option>
                                    </Select>
                                </Field>
                                <Button type="submit" fullWidth>
                                    {t('payables.apply')}
                                </Button>
                            </form>
                        </Card>

                        <Card title={t('receivables.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('common.labels.invoice')}</Table.Th>
                                        <Table.Th>{t('customers.title')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.total')}</Table.Th>
                                        <Table.Th className="text-right">{t('common.labels.remaining')}</Table.Th>
                                        <Table.Th className="text-right">{t('payables.dueDate')}</Table.Th>
                                        <Table.Th className="text-center">{t('common.labels.status')}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {rows.length > 0 ? (
                                        rows.map((item) => (
                                            <Table.Tr key={item.id}>
                                                <Table.Td>
                                                    <Link
                                                        href={route('receivables.show', item.id)}
                                                        className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent-text)]"
                                                    >
                                                        {item.invoice}
                                                    </Link>
                                                    {item.transaction_id && (
                                                        <p className="text-[11px] text-[var(--m-muted)]">POS #{item.transaction_id}</p>
                                                    )}
                                                </Table.Td>
                                                <Table.Td>
                                                    {item.customer?.name || t('common.labels.generalCustomer')}
                                                </Table.Td>
                                                <Table.Td className="text-right">{formatCurrency(item.total)}</Table.Td>
                                                <Table.Td className="text-right">
                                                    <span className="font-semibold text-[var(--m-accent-text)]">
                                                        {formatCurrency(item.remaining)}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td className="text-right">{formatDate(item.due_date)}</Table.Td>
                                                <Table.Td className="text-center">
                                                    <Badge tone={modernTone(statusMeta(receivableStatus, item.status, t).tone)}>
                                                        {statusMeta(receivableStatus, item.status, t).label}
                                                    </Badge>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))
                                    ) : (
                                        <Table.Td colSpan={6}>
                                            <EmptyState icon={IconAlertCircle} title={t('receivables.emptyNota')} />
                                        </Table.Td>
                                    )}
                                </Table.Tbody>
                            </Table>
                        </Card>

                        <div className="flex flex-col gap-3 sm:hidden">
                            {rows.length ? (
                                rows.map((item) => {
                                    const status = statusMeta(receivableStatus, item.status, t);

                                    return (
                                        <Link
                                            key={item.id}
                                            href={route('receivables.show', item.id)}
                                            className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <p className="text-base font-semibold text-[var(--m-text)]">{item.invoice}</p>
                                                    {item.transaction_id && (
                                                        <p className="text-[11px] text-[var(--m-muted)]">POS #{item.transaction_id}</p>
                                                    )}
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {t('common.labels.dueDateColon')} {formatDate(item.due_date)}
                                                    </p>
                                                </div>
                                                <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                                <div>
                                                    <p className="text-xs text-[var(--m-muted)]">{t('common.labels.customerSingular')}</p>
                                                    <p className="font-medium">
                                                        {item.customer?.name || t('common.labels.generalCustomer')}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-[var(--m-muted)]">{t('common.labels.total')}</p>
                                                    <p className="font-medium">{formatCurrency(item.total)}</p>
                                                </div>
                                            </div>
                                            <p className="text-right text-sm font-semibold text-[var(--m-accent-text)]">
                                                {t('payables.remainingAmount', { amount: formatCurrency(item.remaining) })}
                                            </p>
                                        </Link>
                                    );
                                })
                            ) : (
                                <Card bodyClassName="p-6">
                                    <EmptyState title={t('receivables.emptyNota')} />
                                </Card>
                            )}
                        </div>

                        <Pagination links={receivables?.links} perPage={receivables?.per_page} />
                    </>
                )}
            </div>
        </>
    );
}

ReceivablesIndex.layout = (page) => <DashboardLayout children={page} />;
