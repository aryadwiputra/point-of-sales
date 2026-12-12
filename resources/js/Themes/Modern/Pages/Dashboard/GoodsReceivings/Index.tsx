import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { useAuthorization } from '@/Utils/authorization';
import { formatDateTime } from '@/Utils/format';
import { IconCirclePlus, IconEye, IconTruckDelivery } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

export default function Index({ receivings, filters }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    const handleFilterChange = (key, value) => {
        router.get(
            route('goods-receivings.index'),
            { ...filters, [key]: value },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('goodsReceivings.title')} />
            <PageHeader
                className="mb-6"
                title={t('goodsReceivings.title')}
                description={t('goodsReceivings.subtitle')}
                actions={
                    can('goods-receivings-create') && (
                        <Link href={route('goods-receivings.create')} className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}>
                            <IconCirclePlus size={18} aria-hidden="true" />
                            {t('purchaseOrders.receiveGoods')}
                        </Link>
                    )
                }
            />

            <Card bodyClassName="p-4" className="mb-4">
                <Field label={t('supplierReturns.searchDocument')}>
                    <Input
                        type="search"
                        value={filters.search || ''}
                        onChange={(event) => handleFilterChange('search', event.target.value)}
                        placeholder={t('supplierReturns.searchDocumentPlaceholder')}
                    />
                </Field>
            </Card>

            <Card title={t('goodsReceivings.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t('supplierReturns.document')}</Table.Th>
                            <Table.Th>{t('goodsReceivings.poReference')}</Table.Th>
                            <Table.Th>{t('suppliers.singular')}</Table.Th>
                            <Table.Th>{t('goodsReceivings.receivedDate')}</Table.Th>
                            <Table.Th>{t('goodsReceivings.receivedBy')}</Table.Th>
                            <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {receivings.data.length > 0 ? (
                            receivings.data.map((gr) => (
                                <Table.Tr key={gr.id}>
                                    <Table.Td>
                                        <p className="font-semibold text-[var(--m-text)]">{gr.document_number}</p>
                                    </Table.Td>
                                    <Table.Td>
                                        <Link
                                            href={route('purchase-orders.show', gr.purchase_order_id)}
                                            className="text-sm font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                        >
                                            {gr.purchase_order?.document_number || '-'}
                                        </Link>
                                    </Table.Td>
                                    <Table.Td>{gr.supplier?.name || '-'}</Table.Td>
                                    <Table.Td>
                                        {formatDateTime(gr.received_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                    </Table.Td>
                                    <Table.Td>{gr.receiver?.name || '-'}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route('goods-receivings.show', gr.id)}
                                            aria-label={t('common.a11y.viewName', { name: gr.document_number })}
                                            className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                        >
                                            <IconEye size={18} aria-hidden="true" />
                                        </Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Td colSpan={6}>
                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                    <div>
                                        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                            <IconTruckDelivery size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                        </div>
                                        <p className="text-sm text-[var(--m-muted)]">{t('goodsReceivings.empty')}</p>
                                    </div>
                                </div>
                            </Table.Td>
                        )}
                    </Table.Tbody>
                </Table>
            </Card>

            <div className="flex flex-col gap-3 sm:hidden">
                {receivings.data.length ? (
                    receivings.data.map((gr) => (
                        <Link
                            key={gr.id}
                            href={route('goods-receivings.show', gr.id)}
                            className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <p className="text-xs text-[var(--m-muted)]">{t('supplierReturns.document')}</p>
                                    <p className="text-base font-semibold text-[var(--m-text)]">{gr.document_number}</p>
                                </div>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {formatDateTime(gr.received_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                <div>
                                    <p className="text-xs text-[var(--m-muted)]">{t('suppliers.singular')}</p>
                                    <p className="font-medium">{gr.supplier?.name || '-'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-[var(--m-muted)]">{t('goodsReceivings.receivedBy')}</p>
                                    <p className="font-medium">{gr.receiver?.name || '-'}</p>
                                </div>
                            </div>
                            <p className="text-xs text-[var(--m-muted)]">
                                {t('goodsReceivings.poReference')}: {gr.purchase_order?.document_number || '-'}
                            </p>
                        </Link>
                    ))
                ) : (
                    <Card bodyClassName="p-6">
                        <EmptyState title={t('goodsReceivings.empty')} />
                    </Card>
                )}
            </div>

            {receivings.last_page > 1 && (
                <div className="mt-4">
                    <Pagination links={receivings.links} perPage={receivings.per_page} />
                </div>
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;