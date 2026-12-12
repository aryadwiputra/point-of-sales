import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { IconEye, IconPlus } from '@tabler/icons-react';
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

export default function Index({ transfers }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();

    return (
        <>
            <Head title={t('stockTransfers.pageTitle')} />

            <div className="space-y-6">
                <PageHeader
                    title={t('stockTransfers.pageTitle')}
                    description={t('stockTransfers.subtitle')}
                    actions={
                        can('stock-transfers-create') && (
                            <Link href={route('stock-transfers.create')} className={buttonStyles({ className: 'shadow-[var(--m-shadow-soft)]' })}>
                                <IconPlus size={18} aria-hidden="true" />
                                {t('stockTransfers.newTransfer')}
                            </Link>
                        )
                    }
                />

                <Card title={t('stockTransfers.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t('stockTransfers.document')}</Table.Th>
                                <Table.Th>{t('stockTransfers.from')}</Table.Th>
                                <Table.Th>{t('stockTransfers.to')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th>{t('common.labels.item')}</Table.Th>
                                <Table.Th>{t('stockTransfers.createdAt')}</Table.Th>
                                <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {transfers.data.length > 0 ? (
                                transfers.data.map((transfer) => {
                                    const status = statusMeta(stockTransferStatus, transfer.status, t);

                                    return (
                                        <Table.Tr key={transfer.id}>
                                            <Table.Td>
                                                <p className="font-semibold text-[var(--m-text)]">{transfer.document_number}</p>
                                            </Table.Td>
                                            <Table.Td>{transfer.source_warehouse?.name || '-'}</Table.Td>
                                            <Table.Td>{transfer.destination_warehouse?.name || '-'}</Table.Td>
                                            <Table.Td>
                                                <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                            </Table.Td>
                                            <Table.Td>{transfer.items_count}</Table.Td>
                                            <Table.Td>
                                                {formatDateTime(transfer.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <Link
                                                    href={route('stock-transfers.show', transfer.id)}
                                                    aria-label={t('common.a11y.viewName', { name: transfer.document_number })}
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
                                        <EmptyState title={t('stockTransfers.empty')} />
                                    </div>
                                </Table.Td>
                            )}
                        </Table.Tbody>
                    </Table>
                </Card>

                <div className="flex flex-col gap-3 sm:hidden">
                    {transfers.data.length ? (
                        transfers.data.map((transfer) => {
                            const status = statusMeta(stockTransferStatus, transfer.status, t);

                            return (
                                <Link
                                    key={transfer.id}
                                    href={route('stock-transfers.show', transfer.id)}
                                    className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <p className="text-base font-semibold text-[var(--m-text)]">{transfer.document_number}</p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {formatDateTime(transfer.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                            </p>
                                        </div>
                                        <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                    </div>
                                    <div className="space-y-1 text-sm text-[var(--m-text)]">
                                        <p>
                                            <span className="text-xs text-[var(--m-muted)]">{t('stockTransfers.from')}:</span>{' '}
                                            <span className="font-medium">{transfer.source_warehouse?.name || '-'}</span>
                                        </p>
                                        <p>
                                            <span className="text-xs text-[var(--m-muted)]">{t('stockTransfers.to')}:</span>{' '}
                                            <span className="font-medium">{transfer.destination_warehouse?.name || '-'}</span>
                                        </p>
                                    </div>
                                    <p className="text-xs text-[var(--m-muted)]">
                                        {t('common.labels.item')}: {transfer.items_count}
                                    </p>
                                </Link>
                            );
                        })
                    ) : (
                        <Card bodyClassName="p-6">
                            <EmptyState title={t('stockTransfers.empty')} />
                        </Card>
                    )}
                </div>

                {transfers.last_page > 1 && (
                    <Pagination links={transfers.links} perPage={transfers.per_page} />
                )}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;