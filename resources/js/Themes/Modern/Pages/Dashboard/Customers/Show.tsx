import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import {
    IconArrowLeft,
    IconCoins,
    IconCrown,
    IconDatabaseOff,
    IconGift,
    IconReceipt,
    IconTags,
} from '@tabler/icons-react';
import { formatCurrency, formatDate, formatDateTime } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

function EmptyBlock({ children }) {
    return (
        <div className="rounded-xl bg-[var(--m-surface-muted)] px-4 py-8 text-center">
            <IconDatabaseOff size={28} aria-hidden="true" className="mx-auto mb-3 text-[var(--m-faint)]" />
            <p className="text-sm text-[var(--m-muted)]">{children}</p>
        </div>
    );
}

export default function Show({
    customer,
    segments = [],
    manualSegmentIds = [],
    manualSegmentOptions = [],
    stats,
    recentTransactions,
    frequentProducts,
    rewardHistory,
    vouchers,
}) {
    const { t } = useTranslation();
    const segmentForm = useForm({
        segment_ids: manualSegmentIds,
    });
    const hasRecentTransactions = recentTransactions.length > 0;
    const hasRewardHistory = rewardHistory.length > 0;
    const hasFrequentProducts = frequentProducts.length > 0;
    const hasVouchers = vouchers.length > 0;
    const hasSegments = segments.length > 0;

    const submitSegments = (event) => {
        event.preventDefault();
        segmentForm.put(route('customers.segments.sync', customer.id), {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title={t('customers.detailTitle', { name: customer.name })} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route('customers.index')}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent-text)]"
                    >
                        <IconArrowLeft size={16} aria-hidden="true" />
                        {t('customers.back')}
                    </Link>

                    <PageHeader
                        title={customer.name}
                        description={
                            <>
                                {customer.no_telp || '-'} {customer.address ? `• ${customer.address}` : ''}
                            </>
                        }
                        actions={
                            <div className="flex gap-2">
                                <Badge tone="accent">
                                    <IconCoins size={14} aria-hidden="true" />
                                    {customer.loyalty_points} poin
                                </Badge>
                                {!customer.is_loyalty_member ? (
                                    <Link
                                        href={route('customers.upgrade-member', customer.id)}
                                        method="post"
                                        as="button"
                                        className={buttonStyles({ size: 'sm', className: 'rounded-full px-3 font-semibold' })}
                                    >
                                        <IconCrown size={14} aria-hidden="true" />
                                        {t('customers.makeMember')}
                                    </Link>
                                ) : null}
                            </div>
                        }
                    >
                        <div className="mt-2 flex items-center gap-2">
                            <Badge tone={customer.is_loyalty_member ? 'accent' : 'neutral'}>
                                <IconCrown size={14} aria-hidden="true" />
                                {customer.is_loyalty_member ? customer.loyalty_tier : 'non-member'}
                            </Badge>
                        </div>
                        {customer.member_code && (
                            <p className="mt-1 text-sm text-[var(--m-muted)]">Member Code: {customer.member_code}</p>
                        )}
                    </PageHeader>
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                    <div className="space-y-6">
                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-[var(--m-text)]">{t('customers.summary')}</h2>
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('common.labels.totalTransactions')}</p>
                                    <p className="mt-2 text-2xl font-bold text-[var(--m-text)]">{stats?.total_transactions || 0}</p>
                                </div>
                                <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('common.labels.totalSpending')}</p>
                                    <p className="mt-2 text-lg font-bold text-[var(--m-text)]">{formatCurrency(stats?.total_spent || 0)}</p>
                                </div>
                                <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('customers.memberSince')}</p>
                                    <p className="mt-2 text-sm font-semibold text-[var(--m-text)]">
                                        {customer.loyalty_member_since ? formatDate(customer.loyalty_member_since) : '-'}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('customers.lastVisit')}</p>
                                    <p className="mt-2 text-sm font-semibold text-[var(--m-text)]">
                                        {stats?.last_visit ? formatDate(stats.last_visit) : '-'}
                                    </p>
                                </div>
                            </div>
                        </Card>

                        <Card>
                            <div className="mb-4 flex items-center gap-2">
                                <IconTags size={18} aria-hidden="true" className="text-[var(--m-accent)]" />
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('campaigns.segmentCustomer')}</h2>
                            </div>
                            {hasSegments ? (
                                <div className="flex flex-wrap gap-2">
                                    {segments.map((segment) => (
                                        <Badge key={segment.id} tone={segment.source === 'manual' ? 'accent' : 'success'}>
                                            {segment.name}
                                            <span className="rounded-full bg-[var(--m-surface-solid)]/70 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                                                {segment.source}
                                            </span>
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <EmptyBlock>{t('customers.noSegments')}</EmptyBlock>
                            )}
                        </Card>

                        <Card>
                            <div className="mb-4 flex items-center gap-2">
                                <IconReceipt size={18} aria-hidden="true" className="text-[var(--m-accent)]" />
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('customers.recentTransactions')}</h2>
                            </div>
                            {hasRecentTransactions ? (
                                <div className="space-y-3">
                                    {recentTransactions.map((transaction) => (
                                        <div
                                            key={transaction.id}
                                            className="flex items-center justify-between rounded-xl bg-[var(--m-surface-muted)] px-4 py-3"
                                        >
                                            <div>
                                                <p className="text-sm font-semibold text-[var(--m-text)]">{transaction.invoice}</p>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {formatDateTime(transaction.date, { dateStyle: 'medium', timeStyle: 'short' })}
                                                </p>
                                            </div>
                                            <p className="text-sm font-bold text-[var(--m-accent-text)]">{formatCurrency(transaction.total)}</p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyBlock>{t('customers.noTransactions')}</EmptyBlock>
                            )}
                        </Card>

                        <Card>
                            <div className="mb-4 flex items-center gap-2">
                                <IconGift size={18} aria-hidden="true" className="text-[var(--m-accent)]" />
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('common.labels.rewardHistory')}</h2>
                            </div>
                            {hasRewardHistory ? (
                                <div className="space-y-3">
                                    {rewardHistory.map((history) => (
                                        <div key={history.id} className="rounded-xl bg-[var(--m-surface-muted)] px-4 py-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-[var(--m-text)]">
                                                        {history.reference || history.type}
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">{history.notes}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p
                                                        className={`text-sm font-bold ${
                                                            history.points_delta >= 0
                                                                ? 'text-[var(--m-success)]'
                                                                : 'text-[var(--m-danger)]'
                                                        }`}
                                                    >
                                                        {history.points_delta >= 0 ? '+' : ''}
                                                        {history.points_delta} poin
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {formatDateTime(history.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyBlock>{t('common.labels.noRewardHistory')}</EmptyBlock>
                            )}
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-[var(--m-text)]">{t('common.labels.information')}</h2>
                            <div className="space-y-3 text-sm text-[var(--m-muted)]">
                                <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('members.loyaltyTier')}</p>
                                    <p className="mt-1 font-semibold text-[var(--m-text)]">
                                        {customer.is_loyalty_member ? customer.loyalty_tier : t('customers.notMember')}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('common.labels.pointsBalance')}</p>
                                    <p className="mt-1 font-semibold text-[var(--m-text)]">{customer.loyalty_points} poin</p>
                                </div>
                                <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-4">
                                    <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{t('common.labels.totalTransactionValue')}</p>
                                    <p className="mt-1 font-semibold text-[var(--m-text)]">
                                        {formatCurrency(customer.total_spent || stats?.total_spent || 0)}
                                    </p>
                                </div>
                            </div>
                        </Card>

                        <Card>
                            <div className="mb-4 flex items-center gap-2">
                                <IconTags size={18} aria-hidden="true" className="text-[var(--m-accent)]" />
                                <h2 className="text-lg font-semibold text-[var(--m-text)]">{t('customers.manualTag')}</h2>
                            </div>
                            {manualSegmentOptions.length > 0 ? (
                                <form onSubmit={submitSegments} className="space-y-4">
                                    <div className="space-y-3">
                                        {manualSegmentOptions.map((segment) => (
                                            <label
                                                key={segment.value}
                                                className="flex items-start gap-3 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3 text-sm"
                                            >
                                                <Checkbox
                                                    checked={segmentForm.data.segment_ids.includes(segment.value)}
                                                    onChange={(event) => {
                                                        const nextIds = event.target.checked
                                                            ? [...segmentForm.data.segment_ids, segment.value]
                                                            : segmentForm.data.segment_ids.filter((value) => value !== segment.value);
                                                        segmentForm.setData('segment_ids', nextIds);
                                                    }}
                                                    className="mt-0.5"
                                                />
                                                <div>
                                                    <p className="font-medium text-[var(--m-text)]">{segment.label}</p>
                                                    {segment.description ? (
                                                        <p className="text-xs text-[var(--m-muted)]">{segment.description}</p>
                                                    ) : null}
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                    {segmentForm.errors.segment_ids && (
                                        <p className="text-sm text-[var(--m-danger)]">{segmentForm.errors.segment_ids}</p>
                                    )}
                                    <Button type="submit" loading={segmentForm.processing}>
                                        {segmentForm.processing ? t('common.buttons.saving') : t('customers.saveSegment')}
                                    </Button>
                                </form>
                            ) : (
                                <EmptyBlock>{t('customers.noManualSegments')}</EmptyBlock>
                            )}
                        </Card>

                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-[var(--m-text)]">{t('common.labels.favoriteProducts')}</h2>
                            {hasFrequentProducts ? (
                                <div className="flex flex-wrap gap-2">
                                    {frequentProducts.map((product) => (
                                        <Badge key={product.id} tone="accent">
                                            {product.title} x{product.total_qty}
                                        </Badge>
                                    ))}
                                </div>
                            ) : (
                                <EmptyBlock>{t('common.labels.noFavoriteProducts')}</EmptyBlock>
                            )}
                        </Card>

                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-[var(--m-text)]">{t('common.labels.voucher')}</h2>
                            {hasVouchers ? (
                                <div className="space-y-3">
                                    {vouchers.map((voucher) => (
                                        <div key={voucher.id} className="rounded-xl border border-[var(--m-border)] p-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-[var(--m-text)]">{voucher.code}</p>
                                                    <p className="text-xs text-[var(--m-muted)]">{voucher.name}</p>
                                                </div>
                                                <span className="text-xs font-medium text-[var(--m-accent-text)]">
                                                    {voucher.discount_type === 'percentage'
                                                        ? `${voucher.discount_value}%`
                                                        : formatCurrency(voucher.discount_value)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyBlock>{t('customers.noVouchers')}</EmptyBlock>
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;