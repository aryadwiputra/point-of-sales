import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Card from '@/Themes/Modern/Components/UI/Card';
import { IconCheck, IconX, IconEye } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { formatCurrency } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

export default function DiscountApprovals({ pendingTransactions }) {
    const { t } = useTranslation();
    const [pendingAction, setPendingAction] = useState(null);

    const requestConfirmation = (action, tx) => setPendingAction({ action, tx });

    const confirm = () => {
        if (!pendingAction) return;
        const { action, tx } = pendingAction;
        router.post(route(`discount-approvals.${action}`, tx.id), {}, {
            onSuccess: () =>
                toast.success(action === 'approve' ? t('discountApprovals.approved') : t('discountApprovals.rejected')),
            onError: () => toast.error(t('common.labels.error')),
            onFinish: () => setPendingAction(null),
        });
    };

    return (
        <>
            <Head title={t('discountApprovals.pageTitle')} />
            <div className="space-y-6">
                <PageHeader
                    title={t('discountApprovals.pageTitle')}
                    description={t('discountApprovals.pendingCount', { count: pendingTransactions.length })}
                />

                {pendingTransactions.length > 0 ? (
                    <div className="space-y-4">
                        {pendingTransactions.map((tx) => (
                            <Card key={tx.id} bodyClassName="p-5">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-semibold text-[var(--m-text)]">{tx.invoice}</p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {t('common.labels.cashierColon')} {tx.cashier}
                                        </p>
                                        <p className="text-sm text-[var(--m-muted)]">
                                            {t('customers.customerColon')} {tx.customer}
                                        </p>
                                    </div>
                                    <Link
                                        href={route('transactions.print', tx.invoice)}
                                        className="rounded-lg p-2 text-[var(--m-muted)] hover:bg-[var(--m-surface-muted)]"
                                    >
                                        <IconEye size={18} aria-hidden="true" />
                                    </Link>
                                </div>
                                <div className="mt-3 flex items-center gap-4 text-sm">
                                    <span className="text-[var(--m-muted)]">
                                        {t('discountApprovals.discountLabel')}
                                        <strong className="text-[var(--m-danger)]">{formatCurrency(tx.discount)}</strong>
                                    </span>
                                    <span className="text-[var(--m-muted)]">
                                        {t('discountApprovals.totalLabel')}
                                        <strong className="text-[var(--m-text)]">{formatCurrency(tx.grand_total)}</strong>
                                    </span>
                                </div>
                                <div className="mt-4 flex gap-3">
                                    <Button
                                        onClick={() => requestConfirmation('approve', tx)}
                                        className="bg-[var(--m-success)] text-white hover:opacity-90"
                                    >
                                        <IconCheck size={18} aria-hidden="true" />
                                        {t('discountApprovals.approve')}
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => requestConfirmation('deny', tx)}
                                        className="text-[var(--m-danger)]"
                                    >
                                        <IconX size={18} aria-hidden="true" />
                                        {t('dineIn.reject')}
                                    </Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card bodyClassName="p-8 text-center">
                        <IconCheck size={48} aria-hidden="true" className="mx-auto mb-3 text-[var(--m-success)]" />
                        <p className="text-[var(--m-muted)]">{t('discountApprovals.allVerified')}</p>
                    </Card>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={confirm}
                title={
                    pendingAction?.action === 'approve'
                        ? t('discountApprovals.approveTitle')
                        : t('discountApprovals.rejectTitle')
                }
                description={
                    pendingAction
                        ? t(
                              pendingAction.action === 'approve'
                                  ? 'discountApprovals.approveConfirm'
                                  : 'discountApprovals.rejectConfirm',
                              { invoice: pendingAction.tx.invoice },
                          )
                        : ''
                }
                confirmLabel={pendingAction?.action === 'approve' ? t('discountApprovals.approve') : t('discountApprovals.reject')}
                variant={pendingAction?.action === 'approve' ? 'primary' : 'danger'}
            />
        </>
    );
}

DiscountApprovals.layout = (page) => <DashboardLayout children={page} />;