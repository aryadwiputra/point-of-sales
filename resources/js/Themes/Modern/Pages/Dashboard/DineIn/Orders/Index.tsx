import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconClock, IconCheck, IconX, IconDatabaseOff, IconArmchair } from '@tabler/icons-react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import PromptDialog from '@/Themes/Modern/Components/UI/PromptDialog';
import { dineOrderStatus, statusMeta } from '@/Utils/status';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDateTime } from '@/Utils/format';

const STATUS_ICONS = {
    submitted: IconClock,
    accepted: IconCheck,
    completed: IconCheck,
    rejected: IconX,
    cancelled: IconX,
};

const PAY_CONFIG = {
    pay_at_counter: { labelKey: 'dineIn.payAtCounter' },
};

export default function Index({ orders }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const canProcess = can('dine-orders-process');
    const [confirmingOrder, setConfirmingOrder] = useState(null);
    const [rejectingOrder, setRejectingOrder] = useState(null);

    const handleAccept = (order) => setConfirmingOrder(order);
    const handleReject = (order) => setRejectingOrder(order);

    const confirmAccept = () => {
        if (!confirmingOrder) return;
        router.post(
            route('dine-orders.accept', confirmingOrder.id),
            {},
            {
                onSuccess: () => toast.success(t('dineIn.orderAccepted')),
                onError: () => toast.error(t('dineIn.orderAcceptFailed')),
                onFinish: () => setConfirmingOrder(null),
            }
        );
    };

    const confirmReject = (reason) => {
        if (!rejectingOrder) return;
        router.post(
            route('dine-orders.reject', rejectingOrder.id),
            { reason },
            {
                onSuccess: () => toast.success(t('dineIn.orderRejected')),
                onError: () => toast.error(t('dineIn.orderRejectFailed')),
                onFinish: () => setRejectingOrder(null),
            }
        );
    };

    return (
        <>
            <Head title={t('dineIn.ordersTitle')} />

            <PageHeader
                title={t('dineIn.ordersTitle')}
                description={t('dineIn.ordersShown', { count: orders.length })}
            />

            {orders.length > 0 ? (
                <div className="space-y-4">
                    {orders.map((order) => {
                        const status = statusMeta(dineOrderStatus, order.status, t);
                        const StatusIcon = STATUS_ICONS[order.status] ?? IconClock;
                        const pay = PAY_CONFIG[order.payment_option] ?? { label: order.payment_option };
                        const payLabel = pay.labelKey ? t(pay.labelKey) : pay.label;

                        return (
                            <Card key={order.id} bodyClassName="!p-0">
                                <div className="p-4 border-b border-[var(--m-border)]">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-[var(--m-text)]">
                                                    {order.table?.name ?? t('dineIn.table')}
                                                </span>
                                                <Badge tone={status.tone === 'slate' ? 'neutral' : status.tone === 'primary' ? 'accent' : status.tone} className="gap-1 px-2.5 py-0.5 font-medium">
                                                    <StatusIcon size={12} />
                                                    {status.label}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-4 text-sm text-[var(--m-muted)]">
                                                <span>{order.item_count} item</span>
                                                <span>Subtotal: {formatCurrency(order.subtotal ?? 0)}</span>
                                                <span>{payLabel}</span>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {canProcess && order.status === 'submitted' && (
                                                <>
                                                    <Button onClick={() => handleAccept(order)}>
                                                        <IconCheck size={16} strokeWidth={1.5} />{t('dineIn.accept')}
                                                    </Button>
                                                    <Button
                                                        variant="secondary"
                                                        onClick={() => handleReject(order)}
                                                    >
                                                        <IconX size={16} strokeWidth={1.5} />{t('dineIn.reject')}
                                                    </Button>
                                                </>
                                            )}
                                            {order.dine_session_id && ['accepted', 'completed'].includes(order.status) && (
                                                <Link
                                                    href={route('dine-tables.index')}
                                                    className={buttonStyles({ variant: 'secondary' })}
                                                >
                                                    <IconArmchair size={16} strokeWidth={1.5} />{t('dineIn.viewTableBill')}
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4">
                                    <div className="space-y-2">
                                        {(order.items ?? []).map((item) => (
                                            <div key={item.id} className="flex justify-between items-center py-2 border-b border-[var(--m-border)] last:border-0">
                                                <div>
                                                    <p className="text-sm font-medium text-[var(--m-text)]">
                                                        {item.product?.title ?? t('products.title')}
                                                    </p>
                                                    {item.note && (
                                                        <p className="text-xs text-[var(--m-muted)] mt-0.5">{t('common.labels.noteColon')} {item.note}</p>
                                                    )}
                                                    {item.bill && (
                                                        <p className="text-[11px] text-[var(--m-muted)]">
                                                            Bill {item.bill.sequence} · {item.bill.status}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm text-[var(--m-text)]">
                                                        {item.qty}x {formatCurrency(item.price)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {order.notes && (
                                        <div className="mt-3 pt-3 border-t border-[var(--m-border)]">
                                            <p className="text-sm text-[var(--m-muted)]">
                                                <span className="font-medium">{t('dineIn.notesLabel')}</span> {order.notes}
                                            </p>
                                        </div>
                                    )}

                                    <div className="mt-3 pt-3 border-t border-[var(--m-border)] flex justify-between items-center">
                                        <span className="text-xs text-[var(--m-muted)]">
                                            {formatDateTime(order.created_at, {
                                                dateStyle: 'medium',
                                                timeStyle: 'short',
                                            })}
                                        </span>
                                        <span className="text-sm font-semibold text-[var(--m-text)]">
                                            Total: {formatCurrency(order.subtotal ?? 0)}
                                        </span>
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t('dineIn.noOrdersTitle')}
                    description={t('dineIn.noOrdersHint')}
                />
            )}

            <ConfirmDialog
                open={Boolean(confirmingOrder)}
                onClose={() => setConfirmingOrder(null)}
                onConfirm={confirmAccept}
                title={t('dineIn.acceptOrder')}
                description={t('dineIn.acceptConfirm')}
                confirmLabel={t('dineIn.accept')}
                variant="primary"
            />

            <PromptDialog
                open={Boolean(rejectingOrder)}
                onClose={() => setRejectingOrder(null)}
                onSubmit={confirmReject}
                title={t('dineIn.rejectOrder')}
                description={t('dineIn.rejectReason')}
                label={t('dineIn.reason')}
                placeholder={t('dineIn.optional')}
                confirmLabel={t('dineIn.reject')}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
