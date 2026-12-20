import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import { IconEye, IconRotateClockwise2 } from '@tabler/icons-react';
import { formatCurrency, formatDate } from '@/Utils/format';
import { salesReturnStatus, salesReturnType, statusMeta } from '@/Utils/status';
import { modernTone } from '@/Utils/modernTone';
import { useTranslation } from 'react-i18next';

export default function Index({ salesReturns }) {
    const { t } = useTranslation();
    const rows = salesReturns.data || [];

    return (
        <>
            <Head title={t('salesReturns.pageTitle')} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t('salesReturns.pageTitle')}
                    description={t('salesReturns.subtitle')}
                />

                <Card title={t('salesReturns.listTitle')} bodyClassName="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t('salesReturns.code')}</Table.Th>
                                    <Table.Th>{t('common.labels.invoice')}</Table.Th>
                                    <Table.Th>{t('common.labels.date')}</Table.Th>
                                    <Table.Th>{t('customers.title')}</Table.Th>
                                    <Table.Th>{t('salesReturns.method')}</Table.Th>
                                    <Table.Th className="text-right">{t('salesReturns.amount')}</Table.Th>
                                    <Table.Th className="text-center">{t('common.labels.status')}</Table.Th>
                                    <Table.Th className="text-center">{t('common.labels.action')}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.length > 0 ? (
                                    rows.map((item) => {
                                        const status = statusMeta(salesReturnStatus, item.status, t);
                                        const method = statusMeta(salesReturnType, item.return_type, t);

                                        return (
                                            <Table.Tr key={item.id}>
                                                <Table.Td className="font-medium text-[var(--m-text)]">{item.code}</Table.Td>
                                                <Table.Td>{item.transaction?.invoice || '-'}</Table.Td>
                                                <Table.Td>{formatDate(item.created_at, { dateStyle: 'medium' })}</Table.Td>
                                                <Table.Td>{item.customer?.name || t('common.labels.generalCustomer')}</Table.Td>
                                                <Table.Td>
                                                    <Badge tone={modernTone(method.tone)}>{method.label}</Badge>
                                                </Table.Td>
                                                <Table.Td className="text-right font-medium text-[var(--m-text)]">
                                                    {formatCurrency(item.total_return_amount)}
                                                </Table.Td>
                                                <Table.Td className="text-center">
                                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                                </Table.Td>
                                                <Table.Td className="text-center">
                                                    <Link
                                                        href={route('sales-returns.show', item.id)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--m-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--m-text)] transition hover:bg-[var(--m-surface-muted)]"
                                                    >
                                                        <IconEye size={14} aria-hidden="true" />
                                                        {t('salesReturns.view')}
                                                    </Link>
                                                </Table.Td>
                                            </Table.Tr>
                                        );
                                    })
                                ) : (
                                    <Table.Tr>
                                        <Table.Td colSpan={8}>
                                            <EmptyState icon={IconRotateClockwise2} title={t('salesReturns.empty')} />
                                        </Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {salesReturns.links?.length > 3 && <Pagination links={salesReturns.links} perPage={salesReturns.per_page} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;