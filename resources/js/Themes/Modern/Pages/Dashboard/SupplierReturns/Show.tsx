import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router } from '@inertiajs/react';
import Button from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { statusMeta, supplierReturnStatus } from '@/Utils/status';
import { IconArrowLeft, IconCheck, IconCircleX, IconTruckReturn } from '@tabler/icons-react';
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

export default function Show({ return: ret }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const canEdit = can('supplier-returns-update');
    const returnStatus = statusMeta(supplierReturnStatus, ret.status, t);

    const completeReturn = () => {
        router.post(route('supplier-returns.complete', ret.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('supplierReturns.completeSuccess')),
            onError: () => toast.error(t('supplierReturns.completeFailed')),
        });
    };

    const cancelReturn = () => {
        router.post(route('supplier-returns.cancel', ret.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t('supplierReturns.cancelSuccess')),
            onError: () => toast.error(t('supplierReturns.cancelFailed')),
        });
    };

    const total = ret.items?.reduce((sum, item) => sum + item.qty_returned * item.unit_price, 0) || 0;

    return (
        <>
            <Head title={ret.document_number} />
            <div className="mb-6">
                <Link
                    href={route('supplier-returns.index')}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                >
                    <IconArrowLeft size={16} aria-hidden="true" />
                    {t('supplierReturns.backToList')}
                </Link>
                <PageHeader
                    title={
                        <span className="inline-flex items-center gap-2">
                            {ret.document_number}
                            <Badge tone={modernTone(returnStatus.tone)}>{returnStatus.label}</Badge>
                        </span>
                    }
                    description={t('supplierReturns.detailDescription', {
                        supplier: ret.supplier?.name || '-',
                        creator: ret.creator?.name || '-',
                        date: formatDateTime(ret.created_at, { dateStyle: 'medium', timeStyle: 'short' }),
                    })}
                    actions={
                        ret.status === 'draft' && canEdit && (
                            <>
                                <Button type="button" onClick={completeReturn}>
                                    <IconCheck size={18} aria-hidden="true" />
                                    {t('supplierReturns.completeReturn')}
                                </Button>
                                <Button type="button" variant="danger" onClick={() => setConfirmingCancel(true)}>
                                    <IconCircleX size={18} aria-hidden="true" />
                                    {t('common.buttons.cancelAction')}
                                </Button>
                            </>
                        )
                    }
                >
                    {ret.returned_at && (
                        <p className="text-sm text-[var(--m-muted)]">
                            Diselesaikan: {formatDateTime(ret.returned_at, { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                    )}
                </PageHeader>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Card title={t('supplierReturns.itemsTitle')} bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('products.title')}</Table.Th>
                                    <Table.Th>{t('supplierReturns.qtyReturned')}</Table.Th>
                                    <Table.Th>{t('common.labels.price')}</Table.Th>
                                    <Table.Th>{t('common.labels.subtotal')}</Table.Th>
                                    <Table.Th>{t('supplierReturns.reason')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {ret.items?.length > 0 ? (
                                    ret.items.map((item) => (
                                        <Table.Tr key={item.id}>
                                            <Table.Td>
                                                <p className="font-medium text-[var(--m-text)]">
                                                    {item.product?.title || t('common.labels.productHash', { id: item.product_id })}
                                                </p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.product?.sku || '-'}</p>
                                            </Table.Td>
                                            <Table.Td className="font-semibold">{item.qty_returned}</Table.Td>
                                            <Table.Td>{formatCurrency(item.unit_price)}</Table.Td>
                                            <Table.Td className="font-semibold">
                                                {formatCurrency(item.qty_returned * item.unit_price)}
                                            </Table.Td>
                                            <Table.Td className="text-xs text-[var(--m-muted)]">{item.reason || '-'}</Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Td colSpan={5}>
                                        <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                            <div>
                                                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-muted)]">
                                                    <IconTruckReturn size={28} aria-hidden="true" className="text-[var(--m-faint)]" />
                                                </div>
                                                <p className="text-sm text-[var(--m-muted)]">{t('supplierReturns.noItems')}</p>
                                            </div>
                                        </div>
                                    </Table.Td>
                                )}
                            </Table.Tbody>
                        </Table>
                        {ret.items?.length > 0 && (
                            <div className="mt-4 flex justify-end border-t border-[var(--m-border)] p-4">
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-[var(--m-muted)]">{t('supplierReturns.totalReturn')}</p>
                                    <p className="text-xl font-bold text-[var(--m-danger)]">{formatCurrency(total)}</p>
                                </div>
                            </div>
                        )}
                    </Card>
                </div>

                <div className="space-y-6">
                    {ret.notes && (
                        <Card title={t('common.labels.note')}>
                            <p className="text-sm text-[var(--m-muted)]">{ret.notes}</p>
                        </Card>
                    )}

                    <Card title={t('common.labels.information')}>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('supplierReturns.document')}</span>
                                <span className="font-semibold text-[var(--m-text)]">{ret.document_number}</span>
                            </div>
                            {ret.goodsReceiving && (
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('supplierReturns.grReference')}</span>
                                    <Link
                                        href={route('goods-receivings.show', ret.goodsReceiving.id)}
                                        className="font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                    >
                                        {ret.goodsReceiving.document_number}
                                    </Link>
                                </div>
                            )}
                            {ret.payable && (
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('supplierReturns.payableTitle')}</span>
                                    <Link
                                        href={route('payables.show', ret.payable.id)}
                                        className="font-medium text-[var(--m-accent-text)] hover:opacity-80"
                                    >
                                        {formatCurrency(ret.payable.total)} (Sisa: {formatCurrency(ret.payable.total - ret.payable.paid)})
                                    </Link>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('suppliers.singular')}</span>
                                <span className="font-semibold text-[var(--m-text)]">{ret.supplier?.name || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-[var(--m-muted)]">{t('supplierReturns.createdAt')}</span>
                                <span className="text-[var(--m-text)]">
                                    {formatDateTime(ret.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                </span>
                            </div>
                            {ret.returned_at && (
                                <div className="flex justify-between">
                                    <span className="text-[var(--m-muted)]">{t('supplierReturns.completedAt')}</span>
                                    <span className="text-[var(--m-text)]">
                                        {formatDateTime(ret.returned_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                    </span>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={confirmingCancel}
                onClose={() => setConfirmingCancel(false)}
                onConfirm={() => {
                    setConfirmingCancel(false);
                    cancelReturn();
                }}
                title={t('supplierReturns.cancelTitle')}
                description={t('supplierReturns.cancelDescription', { document: ret.document_number })}
                confirmLabel={t('common.buttons.cancelAction')}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;