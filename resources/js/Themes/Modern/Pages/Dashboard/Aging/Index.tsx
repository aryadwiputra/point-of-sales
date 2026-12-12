import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Card from '@/Themes/Modern/Components/UI/Card';
import { agingBucketStatus, statusMeta } from '@/Utils/status';
import { formatCurrency } from '@/Utils/format';
import { IconAlertTriangle, IconClock, IconReceipt, IconTruck } from '@tabler/icons-react';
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

export default function AgingIndex() {
    const { t } = useTranslation();
    const { payableAgingSummary, receivableAgingSummary, payableNotifications, receivableNotifications } = usePage().props;

    const payableTotalOutstanding = payableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;
    const receivableTotalOutstanding = receivableAgingSummary?.reduce((s, b) => s + (b.remaining || 0), 0) || 0;

    const payablesDueSoon = payableNotifications?.length || 0;
    const receivablesDueSoon = receivableNotifications?.length || 0;

    return (
        <>
            <Head title={t('aging.pageTitle')} />
            <div className="space-y-6">
                <PageHeader title={t('aging.pageTitle')} description={t('aging.subtitle')} />

                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    <Card bodyClassName="p-5">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-[var(--m-danger-soft)] p-2">
                                <IconTruck size={20} aria-hidden="true" className="text-[var(--m-danger)]" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                {t('aging.totalPayable')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-[var(--m-text)]">{formatCurrency(payableTotalOutstanding)}</p>
                        <p className="mt-1 text-xs text-[var(--m-muted)]">{t('aging.dueSoonCount', { count: payablesDueSoon })}</p>
                    </Card>

                    <Card bodyClassName="p-5">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-[var(--m-accent-soft)] p-2">
                                <IconReceipt size={20} aria-hidden="true" className="text-[var(--m-accent-text)]" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                {t('aging.totalReceivable')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-[var(--m-text)]">{formatCurrency(receivableTotalOutstanding)}</p>
                        <p className="mt-1 text-xs text-[var(--m-muted)]">{t('aging.dueSoonCount', { count: receivablesDueSoon })}</p>
                    </Card>

                    <Card bodyClassName="p-5">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-[var(--m-warning-soft)] p-2">
                                <IconAlertTriangle size={20} aria-hidden="true" className="text-[var(--m-warning)]" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                {t('aging.payableOverdue')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-[var(--m-warning)]">
                            {formatCurrency(
                                (payableAgingSummary?.find((b) => b.bucket === '90+')?.remaining || 0) +
                                    (payableAgingSummary?.find((b) => b.bucket === '61-90')?.remaining || 0),
                            )}
                        </p>
                        <p className="mt-1 text-xs text-[var(--m-muted)]">61+ hari</p>
                    </Card>

                    <Card bodyClassName="p-5">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="rounded-lg bg-[var(--m-danger-soft)] p-2">
                                <IconReceipt size={20} aria-hidden="true" className="text-[var(--m-danger)]" />
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">
                                {t('aging.receivableOverdue')}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-[var(--m-danger)]">
                            {formatCurrency(
                                (receivableAgingSummary?.find((b) => b.bucket === '90+')?.remaining || 0) +
                                    (receivableAgingSummary?.find((b) => b.bucket === '61-90')?.remaining || 0),
                            )}
                        </p>
                        <p className="mt-1 text-xs text-[var(--m-muted)]">61+ hari</p>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card title={t('aging.payableAging')}>
                        <div className="mb-6 space-y-3">
                            {payableAgingSummary?.map((bucket) => (
                                <div key={bucket.bucket} className="flex items-center justify-between">
                                    <Badge tone={modernTone(statusMeta(agingBucketStatus, bucket.bucket, t).tone)}>
                                        {statusMeta(agingBucketStatus, bucket.bucket, t).label}
                                    </Badge>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-[var(--m-text)]">{formatCurrency(bucket.remaining)}</p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {t('receivables.noteCount', { count: bucket.count })}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {payableNotifications?.length > 0 && (
                            <div>
                                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[var(--m-text)]">
                                    <IconClock size={16} aria-hidden="true" className="text-[var(--m-warning)]" />
                                    {t('aging.dueSoon')}
                                </h3>
                                <div className="space-y-2">
                                    {payableNotifications.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={route('payables.show', item.id)}
                                            className="flex items-center justify-between rounded-xl border border-[var(--m-border)] p-3 transition-colors hover:bg-[var(--m-surface-muted)]"
                                        >
                                            <div>
                                                <p className="text-sm font-medium text-[var(--m-text)]">{item.title}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.time}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-semibold text-[var(--m-warning)]">{item.subtitle}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>

                    <Card title={t('aging.receivableAging')}>
                        <div className="mb-6 space-y-3">
                            {receivableAgingSummary?.map((bucket) => (
                                <div key={bucket.bucket} className="flex items-center justify-between">
                                    <Badge tone={modernTone(statusMeta(agingBucketStatus, bucket.bucket, t).tone)}>
                                        {statusMeta(agingBucketStatus, bucket.bucket, t).label}
                                    </Badge>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-[var(--m-text)]">{formatCurrency(bucket.remaining)}</p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {t('receivables.noteCount', { count: bucket.count })}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {receivableNotifications?.length > 0 && (
                            <div>
                                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[var(--m-text)]">
                                    <IconClock size={16} aria-hidden="true" className="text-[var(--m-warning)]" />
                                    {t('aging.dueSoon')}
                                </h3>
                                <div className="space-y-2">
                                    {receivableNotifications.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={route('receivables.show', item.id)}
                                            className="flex items-center justify-between rounded-xl border border-[var(--m-border)] p-3 transition-colors hover:bg-[var(--m-surface-muted)]"
                                        >
                                            <div>
                                                <p className="text-sm font-medium text-[var(--m-text)]">{item.title}</p>
                                                <p className="text-xs text-[var(--m-muted)]">{item.time}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-semibold text-[var(--m-warning)]">{item.subtitle}</p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </>
    );
}

AgingIndex.layout = (page) => <DashboardLayout children={page} />;