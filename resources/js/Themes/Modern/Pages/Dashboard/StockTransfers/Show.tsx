import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import Button from '@/Themes/Modern/Components/UI/Button';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { IconArrowLeft, IconSend, IconCheck, IconX } from '@tabler/icons-react';
import { useAuthorization } from '@/Utils/authorization';
import { formatDateTime } from '@/Utils/format';
import { statusMeta, stockTransferStatus } from '@/Utils/status';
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

export default function Show({ transfer }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [pendingAction, setPendingAction] = useState(null);
    const transferStatus = statusMeta(stockTransferStatus, transfer.status, t);

    const confirmAction = (action, label) => {
        setPendingAction({ action, label });
    };

    const submitPendingAction = () => {
        if (!pendingAction) return;
        router.post(route(`stock-transfers.${pendingAction.action}`, transfer.id));
        setPendingAction(null);
    };

    return (
        <>
            <Head title={`Transfer ${transfer.document_number}`} />

            <div className="space-y-6">
                <div>
                    <Link
                        href={route('stock-transfers.index')}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                    >
                        <IconArrowLeft size={16} aria-hidden="true" />
                        {t('stockTransfers.backToList')}
                    </Link>
                    <PageHeader
                        title={transfer.document_number}
                        actions={
                            <Badge tone={modernTone(transferStatus.tone)} className="px-3 py-1.5 text-sm">
                                {transferStatus.label}
                            </Badge>
                        }
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                    <Card title={t('stockTransfers.detailTitle')}>
                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                    {t('stockTransfers.sourceWarehouse')}
                                </p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">{transfer.source_warehouse?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                    {t('stockTransfers.targetWarehouse')}
                                </p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">{transfer.destination_warehouse?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                    {t('stockOpnames.createdBy')}
                                </p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">{transfer.creator?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                    {t('stockTransfers.createdOn')}
                                </p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">{formatDateTime(transfer.created_at)}</p>
                            </div>
                            {transfer.completed_at && (
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                        {t('stockTransfers.completed')}
                                    </p>
                                    <p className="mt-1 text-sm text-[var(--m-text)]">{formatDateTime(transfer.completed_at)}</p>
                                </div>
                            )}
                            <div className="sm:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                    {t('common.labels.note')}
                                </p>
                                <p className="mt-1 text-sm text-[var(--m-text)]">{transfer.notes || '-'}</p>
                            </div>
                        </div>

                        <h3 className="mt-6 text-base font-semibold text-[var(--m-text)]">{t('stockTransfers.itemsTitle')}</h3>
                        <Table className="mt-3">
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('products.title')}</Table.Th>
                                    <Table.Th className="text-right">{t('common.labels.quantity')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {transfer.items.map((item) => (
                                    <Table.Tr key={item.id}>
                                        <Table.Td>
                                            <p className="font-medium text-[var(--m-text)]">{item.product?.title || '-'}</p>
                                            <p className="text-xs text-[var(--m-muted)]">{item.product?.sku || '-'}</p>
                                        </Table.Td>
                                        <Table.Td className="text-right font-medium">{item.qty}</Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Card>

                    <div className="space-y-4">
                        {transfer.status === 'draft' && (
                            <Card title={t('common.labels.action')}>
                                <div className="mt-4 space-y-3">
                                    {can('stock-transfers-send') && (
                                        <Button fullWidth onClick={() => confirmAction('send', 'mengirim')}>
                                            <IconSend size={18} aria-hidden="true" />
                                            {t('stockTransfers.sendGoods')}
                                        </Button>
                                    )}
                                    {can('stock-transfers-cancel') && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction('cancel', 'membatalkan')}>
                                            <IconX size={18} aria-hidden="true" />
                                            {t('common.buttons.cancelAction')}
                                        </Button>
                                    )}
                                </div>
                            </Card>
                        )}

                        {transfer.status === 'in_transit' && (
                            <Card title={t('common.labels.action')}>
                                <div className="mt-4 space-y-3">
                                    {can('stock-transfers-receive') && (
                                        <Button fullWidth onClick={() => confirmAction('receive', 'menerima')}>
                                            <IconCheck size={18} aria-hidden="true" />
                                            {t('stockTransfers.receiveGoods')}
                                        </Button>
                                    )}
                                    {can('stock-transfers-cancel') && (
                                        <Button fullWidth variant="secondary" onClick={() => confirmAction('cancel', 'membatalkan')}>
                                            <IconX size={18} aria-hidden="true" />
                                            {t('stockTransfers.cancelAndReturn')}
                                        </Button>
                                    )}
                                </div>
                            </Card>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(pendingAction)}
                onClose={() => setPendingAction(null)}
                onConfirm={submitPendingAction}
                title={t('stockTransfers.confirmTransfer')}
                description={pendingAction ? `Yakin ingin ${pendingAction.label} transfer ini?` : ''}
                confirmLabel={t('common.buttons.yesContinue')}
            />
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;