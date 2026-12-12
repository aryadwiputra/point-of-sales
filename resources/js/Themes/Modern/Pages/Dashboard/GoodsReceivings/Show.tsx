import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { IconArrowLeft, IconPackage } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

export default function Show({ receiving }) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={receiving.document_number} />
            <div className="mb-6">
                <Link
                    href={route('goods-receivings.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('goodsReceivings.backToList')}
                </Link>
                <PageHeader
                    title={receiving.document_number}
                    description={
                        <>
                            PO Referensi:{' '}
                            <Link
                                href={route('purchase-orders.show', receiving.purchase_order_id)}
                                className="font-medium text-[var(--m-accent-text)] hover:opacity-80"
                            >
                                {receiving.purchase_order?.document_number || '-'}
                            </Link>{' '}
                            &bull; {t('common.labels.supplierColon')} {receiving.supplier?.name || '-'} &bull;{' '}
                            {t('common.labels.receivedByColon')} {receiving.receiver?.name || '-'} &bull;{' '}
                            {formatDateTime(receiving.received_at, { dateStyle: 'medium', timeStyle: 'short' })}
                        </>
                    }
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <Card title={t('goodsReceivings.itemsReceived')} bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t('products.title')}</Table.Th>
                                <Table.Th>{t('goodsReceivings.qtyReceived')}</Table.Th>
                                <Table.Th>{t('purchaseOrders.unitPrice')}</Table.Th>
                                <Table.Th>{t('common.labels.subtotal')}</Table.Th>
                                <Table.Th>{t('common.labels.note')}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {receiving.items.length > 0 ? (
                                receiving.items.map((item) => {
                                    const unitPrice = item.purchase_order_item?.unit_price || 0;

                                    return (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-[var(--m-text)]">
                                                    {item.product?.title || t('common.labels.productHash', { id: item.product_id })}
                                                </p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.product?.sku || '-'}</p>
                                            </Table.Td>
                                            <Table.Td className="font-semibold">{item.qty_received}</Table.Td>
                                            <Table.Td>{formatCurrency(unitPrice)}</Table.Td>
                                            <Table.Td className="font-semibold">
                                                {formatCurrency(item.qty_received * unitPrice)}
                                            </Table.Td>
                                            <Table.Td className="text-xs text-[var(--m-muted)]">{item.notes || '-'}</Table.Td>
                                        </Table.Tr>
                                    );
                                })
                            ) : (
                                <Table.Td colSpan={5}>
                                    <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                        <div>
                                            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                                <IconPackage size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                            </div>
                                            <p className="text-sm text-[var(--m-muted)]">{t('goodsReceivings.noItems')}</p>
                                        </div>
                                    </div>
                                </Table.Td>
                            )}
                        </Table.Tbody>
                    </Table>
                </Card>

                <div className="space-y-6">
                    {receiving.notes && (
                        <Card title={t('common.labels.note')}>
                            <p className="text-sm text-[var(--m-muted)]">{receiving.notes}</p>
                        </Card>
                    )}
                    <Card title={t('common.labels.information')}>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('supplierReturns.document')}</span>
                                <span className="font-medium text-[var(--m-text)]">{receiving.document_number}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('goodsReceivings.poReference')}</span>
                                <Link
                                    href={route('purchase-orders.show', receiving.purchase_order_id)}
                                    className="font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                >
                                    {receiving.purchase_order?.document_number || '-'}
                                </Link>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('goodsReceivings.receivedDate')}</span>
                                <span className="font-medium text-[var(--m-text)]">
                                    {formatDateTime(receiving.received_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('goodsReceivings.receivedBy')}</span>
                                <span className="font-medium text-[var(--m-text)]">{receiving.receiver?.name || '-'}</span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;