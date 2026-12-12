import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { useAuthorization } from '@/Utils/authorization';
import { formatDateTime } from '@/Utils/format';
import { statusMeta, supplierReturnStatus } from '@/Utils/status';
import { IconCirclePlus, IconEye, IconTruckReturn } from '@tabler/icons-react';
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

export default function Index({ returns, filters, suppliers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route('supplier-returns.index'),
            { ...filters, [key]: value },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('supplierReturns.title')} />
            <PageHeader
                className="mb-6"
                title={t('supplierReturns.title')}
                description={t('supplierReturns.subtitle')}
                actions={
                    can('supplier-returns-create') && (
                        <Link href={route('supplier-returns.create')} className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}>
                            <IconCirclePlus size={18} aria-hidden="true" />
                            {t('supplierReturns.createReturn')}
                        </Link>
                    )
                }
            />

            <Card bodyClassName="p-4" className="mb-4">
                <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-4">
                    <div className="md:col-span-2">
                        <Field label={t('supplierReturns.searchDocument')}>
                            <Input
                                type="search"
                                value={filters.search || ''}
                                onChange={(event) => handleFilterChange('search', event.target.value)}
                                placeholder={t('supplierReturns.searchDocumentPlaceholder')}
                            />
                        </Field>
                    </div>
                    <Field label={t('common.labels.status')}>
                        <Select value={filters.status || ''} onChange={(event) => handleFilterChange('status', event.target.value)}>
                            <option value="">{t('common.labels.allStatus')}</option>
                            <option value="draft">{t('purchaseOrders.status.draft')}</option>
                            <option value="completed">{t('supplierReturns.statusCompleted')}</option>
                            <option value="cancelled">{t('supplierReturns.statusCancelled')}</option>
                        </Select>
                    </Field>
                    <Field label={t('suppliers.singular')}>
                        <Select value={filters.supplier || ''} onChange={(event) => handleFilterChange('supplier', event.target.value)}>
                            <option value="">{t('supplierReturns.allSuppliers')}</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </div>
            </Card>

            <Card title={t('supplierReturns.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t('supplierReturns.document')}</Table.Th>
                            <Table.Th>{t('suppliers.singular')}</Table.Th>
                            <Table.Th>{t('common.labels.status')}</Table.Th>
                            <Table.Th>{t('common.labels.item')}</Table.Th>
                            <Table.Th>{t('common.labels.date')}</Table.Th>
                            <Table.Th>{t('supplierReturns.createdBy')}</Table.Th>
                            <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {returns.data.length > 0 ? (
                            returns.data.map((ret) => {
                                const status = statusMeta(supplierReturnStatus, ret.status, t);

                                return (
                                    <Table.Tr key={ret.id}>
                                        <Table.Td>
                                            <p className="font-semibold text-[var(--m-text)]">{ret.document_number}</p>
                                            <p className="text-xs text-[var(--m-muted)]">{ret.created_at?.split('T')[0]}</p>
                                        </Table.Td>
                                        <Table.Td>{ret.supplier?.name || '-'}</Table.Td>
                                        <Table.Td>
                                            <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                        </Table.Td>
                                        <Table.Td>{ret.items_count}</Table.Td>
                                        <Table.Td>
                                            {formatDateTime(ret.returned_at || ret.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                        </Table.Td>
                                        <Table.Td>{ret.creator?.name || '-'}</Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route('supplier-returns.show', ret.id)}
                                                aria-label={t('common.a11y.viewName', { name: ret.document_number })}
                                                className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                            >
                                                <IconEye size={18} aria-hidden="true" />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                );
                            })
                        ) : (
                            <Table.Td colSpan={7}>
                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                    <div>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                            <IconTruckReturn size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                        </div>
                                        <p className="text-sm text-[var(--m-muted)]">{t('supplierReturns.empty')}</p>
                                    </div>
                                </div>
                            </Table.Td>
                        )}
                    </Table.Tbody>
                </Table>
            </Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {returns.data.length ? (
                    returns.data.map((ret) => {
                        const status = statusMeta(supplierReturnStatus, ret.status, t);

                        return (
                            <Link
                                key={ret.id}
                                href={route('supplier-returns.show', ret.id)}
                                className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <p className="text-xs text-[var(--m-muted)]">{t('supplierReturns.document')}</p>
                                        <p className="text-base font-semibold text-[var(--m-text)]">{ret.document_number}</p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {formatDateTime(ret.returned_at || ret.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                        </p>
                                    </div>
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                    <div>
                                        <p className="text-xs text-[var(--m-muted)]">{t('suppliers.singular')}</p>
                                        <p className="font-medium">{ret.supplier?.name || '-'}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-[var(--m-muted)]">{t('common.labels.item')}</p>
                                        <p className="font-medium">{ret.items_count}</p>
                                    </div>
                                </div>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {t('supplierReturns.createdBy')}: {ret.creator?.name || '-'}
                                </p>
                            </Link>
                        );
                    })
                ) : (
                    <Card bodyClassName="p-6">
                        <EmptyState title={t('supplierReturns.empty')} />
                    </Card>
                )}
            </div>

            {returns.last_page > 1 && (
                <div className="mt-4">
                    <Pagination links={returns.links} perPage={returns.per_page} />
                </div>
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;