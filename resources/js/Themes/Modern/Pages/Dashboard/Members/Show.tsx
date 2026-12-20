import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import {
    IconArrowLeft,
    IconCoins,
    IconCrown,
    IconCheck,
    IconDatabaseOff,
    IconGift,
    IconLink,
    IconPencil,
    IconReceipt,
    IconTags,
} from '@tabler/icons-react';
import { formatCurrency, formatDate, formatDateTime } from '@/Utils/format';
import { useTranslation } from 'react-i18next';

function InfoBox({ label, children }) {
    return (
        <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-4">
            <p className="text-xs uppercase tracking-wide text-[var(--m-muted)]">{label}</p>
            <p className="mt-1 text-sm font-semibold text-[var(--m-text)]">{children}</p>
        </div>
    );
}

function SectionCard({ title, icon: Icon = null, children }) {
    return (
        <Card bodyClassName="p-5">
            <div className="mb-4 flex items-center gap-2">
                {Icon ? <Icon size={18} className="text-[var(--m-accent)]" aria-hidden="true" /> : null}
                <h2 className="text-lg font-semibold text-[var(--m-text)]">{title}</h2>
            </div>
            {children}
        </Card>
    );
}

function EmptyPanel({ label }) {
    return (
        <div className="rounded-xl bg-[var(--m-surface-muted)] px-4 py-8 text-center">
            <IconDatabaseOff size={28} className="mx-auto mb-3 text-[var(--m-faint)]" aria-hidden="true" />
            <p className="text-sm text-[var(--m-muted)]">{label}</p>
        </div>
    );
}

export default function Show({
    member,
    portalUrl,
    stats,
    recentTransactions = [],
    frequentProducts = [],
    rewardHistory = [],
    vouchers = [],
    segments = [],
}) {
    const { t } = useTranslation();
    const [portalCopied, setPortalCopied] = useState(false);

    return (
        <>
            <Head title={t('members.detailTitle', { name: member.name })} />

            <div className="w-full">
                <div className="mb-6">
                    <Link
                        href={route('members.index')}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] transition hover:text-[var(--m-accent)]"
                    >
                        <IconArrowLeft size={16} aria-hidden="true" />
                        {t('members.back')}
                    </Link>

                    <PageHeader
                        title={member.name}
                        description={
                            <>
                                {member.no_telp || '-'}
                                {member.address ? ` • ${member.address}` : ''}
                            </>
                        }
                        actions={
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--m-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--m-accent-text)]">
                                    <IconCoins size={14} aria-hidden="true" />
                                    {member.loyalty_points || 0} poin
                                </span>
                                <Link
                                    href={route('members.edit', member.id)}
                                    className={buttonStyles({ variant: 'secondary' })}
                                >
                                    <IconPencil size={16} aria-hidden="true" />
                                    {t('members.edit')}
                                </Link>
                            </div>
                        }
                    >
                        <div className="mt-2 flex items-center gap-2">
                            <Badge tone="accent">
                                <IconCrown size={14} aria-hidden="true" />
                                {member.loyalty_tier || 'regular'}
                            </Badge>
                            <Badge tone={member.is_loyalty_member ? 'success' : 'neutral'}>
                                {member.is_loyalty_member ? t('common.labels.active') : t('common.labels.inactive')}
                            </Badge>
                        </div>
                        <p className="mt-1 text-sm text-[var(--m-muted)]">
                            {t('members.memberCodeLabel')}: {member.member_code || '-'}
                        </p>
                        {portalUrl && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => {
                                        navigator.clipboard?.writeText(portalUrl);
                                        setPortalCopied(true);
                                        setTimeout(() => setPortalCopied(false), 2000);
                                    }}
                                >
                                    {portalCopied ? <IconCheck size={14} aria-hidden="true" /> : <IconLink size={14} aria-hidden="true" />}
                                    {portalCopied ? t('customers.portalLinkCopied') : t('customers.copyPortalLink')}
                                </Button>
                                <a
                                    href={portalUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold text-[var(--m-accent)] hover:underline"
                                >
                                    {t('customers.portalTitle')}
                                </a>
                            </div>
                        )}
                    </PageHeader>
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                    <div className="space-y-6">
                        <SectionCard title={t('members.summary')}>
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <InfoBox label={t('common.labels.totalTransactions')}>
                                    {stats?.total_transactions || 0}
                                </InfoBox>
                                <InfoBox label={t('common.labels.totalSpending')}>
                                    {formatCurrency(stats?.total_spent || 0)}
                                </InfoBox>
                                <InfoBox label={t('customers.memberSince')}>
                                    {member.loyalty_member_since ? formatDate(member.loyalty_member_since) : '-'}
                                </InfoBox>
                                <InfoBox label={t('customers.lastVisit')}>
                                    {stats?.last_visit ? formatDate(stats.last_visit) : '-'}
                                </InfoBox>
                            </div>
                        </SectionCard>

                        <SectionCard title={t('members.transactions')} icon={IconReceipt}>
                            {recentTransactions.length > 0 ? (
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
                                            <p className="text-sm font-bold text-[var(--m-accent)]">
                                                {formatCurrency(transaction.total)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyPanel label={t('members.noTransactions')} />
                            )}
                        </SectionCard>

                        <SectionCard title={t('common.labels.rewardHistory')} icon={IconGift}>
                            {rewardHistory.length > 0 ? (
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
                                <EmptyPanel label={t('common.labels.noRewardHistory')} />
                            )}
                        </SectionCard>
                    </div>

                    <div className="space-y-6">
                        <Card title={t('members.info')} bodyClassName="space-y-3 p-5">
                            <InfoBox label={t('members.loyaltyTier')}>{member.loyalty_tier || 'regular'}</InfoBox>
                            <InfoBox label={t('common.labels.pointsBalance')}>{member.loyalty_points || 0} poin</InfoBox>
                            <InfoBox label={t('common.labels.totalTransactionValue')}>
                                {formatCurrency(stats?.total_spent || 0)}
                            </InfoBox>
                        </Card>

                        <SectionCard title={t('members.relatedSegments')} icon={IconTags}>
                            {segments.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {segments.map((segment) => (
                                        <span
                                            key={segment.id}
                                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                                                segment.source === 'manual'
                                                    ? 'bg-[var(--m-accent-soft)] text-[var(--m-accent-text)]'
                                                    : 'bg-[var(--m-success-soft)] text-[var(--m-success)]'
                                            }`}
                                        >
                                            {segment.name}
                                            <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] uppercase tracking-wide text-[var(--m-text)] dark:bg-slate-900/40">
                                                {segment.source}
                                            </span>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <EmptyPanel label={t('members.noSegments')} />
                            )}
                        </SectionCard>

                        <Card title={t('common.labels.favoriteProducts')} bodyClassName="p-5">
                            {frequentProducts.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {frequentProducts.map((product) => (
                                        <span
                                            key={product.id}
                                            className="inline-flex rounded-full bg-[var(--m-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--m-accent-text)]"
                                        >
                                            {product.title} x{product.total_qty}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <EmptyPanel label={t('common.labels.noFavoriteProducts')} />
                            )}
                        </Card>

                        <Card title={t('members.vouchers')} bodyClassName="p-5">
                            {vouchers.length > 0 ? (
                                <div className="space-y-3">
                                    {vouchers.map((voucher) => (
                                        <div
                                            key={voucher.id}
                                            className="rounded-xl border border-[var(--m-border)] p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-[var(--m-text)]">{voucher.code}</p>
                                                    <p className="text-xs text-[var(--m-muted)]">{voucher.name}</p>
                                                </div>
                                                <span className="text-xs font-medium text-[var(--m-accent)]">
                                                    {voucher.discount_type === 'percentage'
                                                        ? `${voucher.discount_value}%`
                                                        : formatCurrency(voucher.discount_value)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyPanel label={t('members.noVouchers')} />
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;