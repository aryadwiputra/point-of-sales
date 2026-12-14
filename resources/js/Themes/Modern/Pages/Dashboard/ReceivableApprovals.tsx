import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Card from '@/Themes/Modern/Components/UI/Card';
import { IconCheck, IconX } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { formatCurrency, formatDate } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

export default function ReceivableApprovals({ pendingPayments = [] }) {
    const { t } = useTranslation();
    const [pendingAction, setPendingAction] = useState(null);

    const requestConfirmation = (action, payment) => setPendingAction({ action, payment });

    const confirm = () => {
        if (!pendingAction) return;
        const { action, payment } = pendingAction;
        router.post(route(`receivable-approvals.${action}`, payment.id), {}, {
            onSuccess: () =>
                toast.success(
                    action === 'approve' ? t('receivableApprovals.approved') : t('receivableApprovals.rejected'),
                ),
            onError: () => toast.error(t('common.labels.error')),
            onFinish: () => setPendingAction(null),
        });
    };

    return (
        <>
            <Head title={t('receivableApprovals.pageTitle')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('receivableApprovals.pageTitle')}
                    description={t('receivableApprovals.pendingCount', { count: pendingPayments.length })}
                />

                {pendingPayments.length > 0 ? (
                    <div className="space-y-4">
                        {pendingPayments.map((payment) => (
                            <Card key={payment.id} bodyClassName="p-5">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-semibold text-[var(--m-text)]">{payment.invoice}</p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {t('receivableApprovals.customerLabel')} {payment.customer}
                                        </p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {t('receivableApprovals.requestedBy')} {payment.requested_by} •{' '}
                                            {payment.requested_at ? formatDate(payment.requested_at) : '-'}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-[var(--m-warning-soft)] px-3 py-1 text-xs font-medium text-[var(--m-warning)]">
                                        {t('receivableApprovals.pendingBadge')}
                                    </span>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                                    <span className="text-[var(--m-muted)]">
                                        {t('receivableApprovals.amountLabel')}
                                        <strong className="text-[var(--m-success)]">
                                            {formatCurrency(payment.amount)}
                                        </strong>
                                    </span>
                                    <span className="text-[var(--m-muted)]">
                                        {t('receivableApprovals.methodLabel')}{' '}
                                        <strong className="text-[var(--m-text)]">{payment.method || '-'}</strong>
                                    </span>
                                    {payment.paid_at && (
                                        <span className="text-[var(--m-muted)]">
                                            {t('common.labels.paidDate')}{' '}
                                            <strong className="text-[var(--m-text)]">
                                                {formatDate(payment.paid_at)}
                                            </strong>
                                        </span>
                                    )}
                                </div>
                                {payment.note && (
                                    <p className="mt-2 text-sm text-[var(--m-muted)]">{payment.note}</p>
                                )}
                                <div className="mt-4 flex gap-3">
                                    <Button
                                        onClick={() => requestConfirmation('approve', payment)}
                                        className="bg-[var(--m-success)] text-white hover:opacity-90"
                                    >
                                        <IconCheck size={18} aria-hidden="true" />
                                        {t('receivableApprovals.approve')}
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => requestConfirmation('deny', payment)}
                                        className="text-[var(--m-danger)]"
                                    >
                                        <IconX size={18} aria-hidden="true" />
                                        {t('receivableApprovals.reject')}
                                    </Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card bodyClassName="p-8 text-center">
                        <IconCheck size={48} aria-hidden="true" className="mx-auto mb-3 text-[var(--m-success)]" />
                        <p className="text-[var(--m-muted)]">{t('receivableApprovals.noPending')}</p>
                    </Card>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={confirm}
                title={
                    pendingAction?.action === 'approve'
                        ? t('receivableApprovals.approve')
                        : t('receivableApprovals.reject')
                }
                description={
                    pendingAction
                        ? t(
                              pendingAction.action === 'approve'
                                  ? 'receivableApprovals.approveConfirm'
                                  : 'receivableApprovals.rejectConfirm',
                              {
                                  invoice: pendingAction.payment.invoice,
                                  amount: formatCurrency(pendingAction.payment.amount),
                              },
                          )
                        : ''
                }
                confirmLabel={
                    pendingAction?.action === 'approve'
                        ? t('receivableApprovals.approve')
                        : t('receivableApprovals.reject')
                }
                variant={pendingAction?.action === 'approve' ? 'primary' : 'danger'}
            />
        </>
    );
}

ReceivableApprovals.layout = (page) => <DashboardLayout children={page} />;