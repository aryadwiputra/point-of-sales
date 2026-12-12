import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { purchaseOrderStatus, statusMeta } from '@/Utils/status';
import { IconArrowLeft, IconCheck, IconCircleX, IconPackage, IconTruckDelivery } from '@tabler/icons-react';
import toast from 'react-hot-toast';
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

export default function Show({ order }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const canEdit = can('purchase-orders-update');
    const canCreateReceiving = can('goods-receivings-create');
    const orderStatus = statusMeta(purchaseOrderStatus, order.status, t);

    const placeOrder = () => {
        router.post(route('purchase-orders.place', order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('purchaseOrders.orderSuccess')),
            onError: () => toast.error(t('purchaseOrders.orderFailed')),
        });
    };

    const cancelOrder = () => {
        router.post(route('purchase-orders.cancel', order.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('purchaseOrders.cancelSuccess')),
            onError: () => toast.error(t('purchaseOrders.cancelFailed')),
        });
    };

    const canPlace = order.status === 'draft' && canEdit;
    const canCancel = ['draft', 'ordered', 'partial_received'].includes(order.status) && canEdit;

    return (
        <>
            <Head title={order.document_number} />
            <div className="mb-6">
                <Link
                    href={route('purchase-orders.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('purchaseOrders.backToList')}
                </Link>
                <PageHeader
                    title={
                        <span className="inline-flex items-center gap-2">
                            {order.document_number}
                            <Badge tone={modernTone(orderStatus.tone)}>{orderStatus.label}</Badge>
                        </span>
                    }
                    description={
                        <>
                            {t('common.labels.supplierColon')} {order.supplier?.name || '-'} &bull;{' '}
                            {t('common.labels.createdByWithName', { name: order.creator?.name || '-' })} &bull;{' '}
                            {formatDateTime(order.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                        </>
                    }
                    actions={
                        <>
                            {canPlace && (
                                <Button type="button" onClick={placeOrder}>
                                    <IconCheck size={18} aria-hidden="true" />
                                    {t('purchaseOrders.orderToSupplier')}
                                </Button>
                            )}
                            {canCancel && (
                                <Button type="button" variant="danger" onClick={() => setConfirmingCancel(true)}>
                                    <IconCircleX size={18} aria-hidden="true" />
                                    {t('purchaseOrders.cancelPO')}
                                </Button>
                            )}
                            {canCreateReceiving && ['ordered', 'partial_received'].includes(order.status) && (
                                <Link
                                    href={route('goods-receivings.create', { purchase_order_id: order.id })}
                                    className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}
                                >
                                    <IconTruckDelivery size={18} aria-hidden="true" />
                                    {t('purchaseOrders.receiveGoods')}
                                </Link>
                            )}
                        </>
                    }
                >
                    {order.ordered_at && (
                        <p className="text-sm text-[var(--m-muted)]">
                            Dipesan: {formatDateTime(order.ordered_at, { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                    )}
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Card title={t('purchaseOrders.itemsTitleShow')} bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('products.title')}</Table.Th>
                                    <Table.Th>{t('purchaseOrders.qtyOrdered')}</Table.Th>
                                    <Table.Th>{t('goodsReceivings.qtyReceived')}</Table.Th>
                                    <Table.Th>{t('common.labels.remaining')}</Table.Th>
                                    <Table.Th>{t('purchaseOrders.unitPrice')}</Table.Th>
                                    <Table.Th>{t('common.labels.subtotal')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {order.items.length > 0 ? (
                                    order.items.map((item) => {
                                        const remaining = item.qty_ordered - item.qty_received;

                                        return (
                                            <Table.Tr key={item.id}>
                                                <Table.Td>
                                                    <p className="font-medium text-[var(--m-text)]">
                                                        {item.product?.title || t('common.labels.productHash', { id: item.product_id })}
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">{item.product?.sku || '-'}</p>
                                                </Table.Td>
                                                <Table.Td>{item.qty_ordered}</Table.Td>
                                                <Table.Td>{item.qty_received}</Table.Td>
                                                <Table.Td>
                                                    <span className={`font-semibold ${remaining > 0 ? 'text-[var(--m-warning)]' : 'text-[var(--m-success)]'}`}>
                                                        {remaining}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td>{formatCurrency(item.unit_price)}</Table.Td>
                                                <Table.Td className="font-semibold">{formatCurrency(item.qty_ordered * item.unit_price)}</Table.Td>
                                            </Table.Tr>
                                        );
                                    })
                                ) : (
                                    <Table.Td colSpan={6}>
                                        <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                            <div>
                                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                                    <IconPackage size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                                </div>
                                                <p className="text-sm text-[var(--m-muted)]">{t('purchaseOrders.noItems')}</p>
                                            </div>
                                        </div>
                                    </Table.Td>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Card>

                    {order.goods_receivings?.length > 0 && (
                        <Card title={t('purchaseOrders.receivingHistory')} bodyClassName="!p-0">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('supplierReturns.document')}</Table.Th>
                                        <Table.Th>{t('goodsReceivings.receivedDate')}</Table.Th>
                                        <Table.Th>{t('common.labels.item')}</Table.Th>
                                        <Table.Th>{t('common.labels.action')}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {order.goods_receivings.map((gr) => (
                                        <Table.Tr key={gr.id}>
                                            <Table.Td className="font-medium text-[var(--m-text)]">{gr.document_number}</Table.Td>
                                            <Table.Td>
                                                {formatDateTime(gr.received_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                            </Table.Td>
                                            <Table.Td>{gr.items?.length || 0}</Table.Td>
                                            <Table.Td>
                                                <Link
                                                    href={route('goods-receivings.show', gr.id)}
                                                    className="text-sm font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                                >
                                                    {t('auditLogs.detail')}
                                                </Link>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Card>
                    )}
                </div>

                <div className="space-y-6">
                    {order.notes && (
                        <Card title={t('common.labels.note')}>
                            <p className="text-sm text-[var(--m-muted)]">{order.notes}</p>
                        </Card>
                    )}

                    {order.payable && (
                        <Card title={t('supplierReturns.payableTitle')}>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('supplierReturns.document')}</span>
                                    <span className="font-medium text-[var(--m-text)]">{order.payable.document_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('common.labels.total')}</span>
                                    <span className="font-medium text-[var(--m-text)]">{formatCurrency(order.payable.total)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('purchaseOrders.paid')}</span>
                                    <span className="font-medium text-[var(--m-text)]">{formatCurrency(order.payable.paid)}</span>
                                </div>
                                <Link
                                    href={route('payables.show', order.payable.id)}
                                    className="mt-3 inline-flex text-sm font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                >
                                    {t('purchaseOrders.viewPayable')}
                                </Link>
                            </div>
                        </Card>
                    )}

                    <Card title={t('common.labels.information')}>
                        <div className="space-y-3 text-sm text-[var(--m-muted)]">
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-4">
                                <p className="font-medium text-[var(--m-text)]">{t('purchaseOrders.flowTitle')}</p>
                                <ul className="mt-2 space-y-2">
                                    <li>{t('purchaseOrders.flowStep1')}</li>
                                    <li>{t('purchaseOrders.flowStep2')}</li>
                                    <li>{t('purchaseOrders.flowStep3')}</li>
                                    <li>{t('purchaseOrders.flowStep4')}</li>
                                </ul>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={confirmingCancel}
                onClose={() => setConfirmingCancel(false)}
                onConfirm={() => {
                    setConfirmingCancel(false);
                    cancelOrder();
                }}
                title={t('purchaseOrders.cancelTitle')}
                description={t('purchaseOrders.cancelDescription', { document: order.document_number })}
                confirmLabel={t('purchaseOrders.cancelPO')}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;