import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import Select from '@/Themes/Modern/Components/UI/Select';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { statusMeta, stockOpnameStatus } from '@/Utils/status';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { useAuthorization } from '@/Utils/authorization';
import { formatDateTime } from '@/Utils/format';
import { IconCirclePlus, IconClipboardCheck, IconEye } from '@tabler/icons-react';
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

export default function Index({ stockOpnames, filters, warehouses = [] }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canCreateStockOpnames = can('stock-opnames-create');

    const handleFilterChange = (key, value) => {
        router.get(
            route('stock-opnames.index'),
            { ...filters, [key]: value },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('stockOpnames.pageTitle')} />

            <PageHeader
                className="mb-6"
                title={t('stockOpnames.pageTitle')}
                description={t('stockOpnames.subtitle')}
                actions={
                    canCreateStockOpnames && (
                        <Link href={route('stock-opnames.create')} className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}>
                            <IconCirclePlus size={18} aria-hidden="true" />
                            {t('stockOpnames.createSession')}
                        </Link>
                    )
                }
            />

            <Card bodyClassName="p-4" className="mb-4">
                <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-5">
                    <Field label={t('stockOpnames.searchCode')}>
                        <Input
                            type="search"
                            value={filters.search || ''}
                            onChange={(event) => handleFilterChange('search', event.target.value)}
                            placeholder={t('stockOpnames.searchCodePlaceholder')}
                        />
                    </Field>

                    <Field label={t('common.labels.status')}>
                        <Select value={filters.status || ''} onChange={(event) => handleFilterChange('status', event.target.value)}>
                            <option value="">{t('common.labels.allStatus')}</option>
                            <option value="draft">{t('purchaseOrders.status.draft')}</option>
                            <option value="finalized">{t('stockOpnames.statusFinalized')}</option>
                        </Select>
                    </Field>

                    <Field label={t('stockOpnames.warehouse')}>
                        <Select value={filters.warehouse_id || ''} onChange={(event) => handleFilterChange('warehouse_id', event.target.value)}>
                            <option value="">{t('stockOpnames.allWarehouses')}</option>
                            {warehouses.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.code} — {w.name}
                                </option>
                            ))}
                        </Select>
                    </Field>

                    <Field label={t('stockOpnames.fromDate')}>
                        <DateInput value={filters.date_from || ''} onChange={(event) => handleFilterChange('date_from', event.target.value)} />
                    </Field>
                    <Field label={t('stockOpnames.toDate')}>
                        <DateInput value={filters.date_to || ''} onChange={(event) => handleFilterChange('date_to', event.target.value)} />
                    </Field>
                </div>
            </Card>

            <Card title={t('stockOpnames.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t('stockOpnames.code')}</Table.Th>
                            <Table.Th>{t('common.labels.status')}</Table.Th>
                            <Table.Th>{t('stockOpnames.itemCount')}</Table.Th>
                            <Table.Th>{t('stockOpnames.createdBy')}</Table.Th>
                            <Table.Th>{t('stockOpnames.finalizedAt')}</Table.Th>
                            <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stockOpnames.data.length > 0 ? (
                            stockOpnames.data.map((stockOpname) => {
                                const status = statusMeta(stockOpnameStatus, stockOpname.status, t);

                                return (
                                    <Table.Tr key={stockOpname.id}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-[var(--m-text)]">{stockOpname.code}</p>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {stockOpname.notes || t('stockOpnames.withoutNotes')}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                        </Table.Td>
                                        <Table.Td>{stockOpname.items_count}</Table.Td>
                                        <Table.Td>{stockOpname.creator?.name || '-'}</Table.Td>
                                        <Table.Td>
                                            {stockOpname.finalized_at
                                                ? `${stockOpname.finalizer?.name || '-'} • ${formatDateTime(stockOpname.finalized_at, { dateStyle: 'medium', timeStyle: 'short' })}`
                                                : '-'}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route('stock-opnames.show', stockOpname.id)}
                                                aria-label={t('common.a11y.viewName', { name: stockOpname.code })}
                                                className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                            >
                                                <IconEye size={18} aria-hidden="true" />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                );
                            })
                        ) : (
                            <Table.Td colSpan={6}>
                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                    <div>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                            <IconClipboardCheck size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                        </div>
                                        <p className="text-sm text-[var(--m-muted)]">{t('stockOpnames.empty')}</p>
                                    </div>
                                </div>
                            </Table.Td>
                        )}
                    </Table.Tbody>
                </Table>
            </Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {stockOpnames.data.length ? (
                    stockOpnames.data.map((stockOpname) => {
                        const status = statusMeta(stockOpnameStatus, stockOpname.status, t);

                        return (
                            <Link
                                key={stockOpname.id}
                                href={route('stock-opnames.show', stockOpname.id)}
                                className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <p className="text-base font-semibold text-[var(--m-text)]">{stockOpname.code}</p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {stockOpname.notes || t('stockOpnames.withoutNotes')}
                                        </p>
                                    </div>
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                    <div>
                                        <p className="text-xs text-[var(--m-muted)]">{t('stockOpnames.itemCount')}</p>
                                        <p className="font-medium">{stockOpname.items_count}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-[var(--m-muted)]">{t('stockOpnames.createdBy')}</p>
                                        <p className="font-medium">{stockOpname.creator?.name || '-'}</p>
                                    </div>
                                </div>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {stockOpname.finalized_at
                                        ? `${stockOpname.finalizer?.name || '-'} • ${formatDateTime(stockOpname.finalized_at, { dateStyle: 'medium', timeStyle: 'short' })}`
                                        : '-'}
                                </p>
                            </Link>
                        );
                    })
                ) : (
                    <Card bodyClassName="p-6">
                        <EmptyState title={t('stockOpnames.empty')} />
                    </Card>
                )}
            </div>

            {stockOpnames.last_page > 1 && (
                <div className="mt-4">
                    <Pagination links={stockOpnames.links} perPage={stockOpnames.per_page} />
                </div>
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;