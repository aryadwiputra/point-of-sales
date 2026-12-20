import { useMemo, useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Button from '@/Themes/Modern/Components/UI/Button';
import StatCard from '@/Themes/Modern/Components/UI/StatCard';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import { modernTone } from '@/Utils/modernTone';
import { cashierShiftDetailStatus, statusMeta } from '@/Utils/status';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { useAuthorization } from '@/Utils/authorization';
import {
    IconArrowLeft,
    IconCashBanknote,
    IconPrinter,
    IconReceipt,
    IconRotateClockwise2,
    IconWallet,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

function DetailRow({ label, value }) {
    return (
        <div className="rounded-xl bg-[var(--m-surface-muted)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">{label}</p>
            <p className="mt-1 text-sm font-semibold text-[var(--m-text)]">{value}</p>
        </div>
    );
}

export default function Show({ cashierShift, canForceClose = false }) {
    const { t } = useTranslation();
    const { errors, auth } = usePage().props;
    const { can } = useAuthorization();
    const [actualCash, setActualCash] = useState(
        cashierShift.actual_cash !== null ? String(cashierShift.actual_cash) : '',
    );
    const [closeNotes, setCloseNotes] = useState(cashierShift.close_notes || '');

    const canCloseShift = useMemo(() => {
        if (cashierShift.status !== 'open') {
            return false;
        }

        return can('cashier-shifts-close') && (cashierShift.user?.id === auth?.user?.id || auth?.super || canForceClose);
    }, [auth?.super, auth?.user?.id, can, canForceClose, cashierShift.status, cashierShift.user?.id]);

    const actualCashNumber = Number(actualCash || 0);
    const difference = actualCash === '' ? null : actualCashNumber - Number(cashierShift.expected_cash || 0);

    const handleCloseShift = (event) => {
        event.preventDefault();

        router.post(route('cashier-shifts.close', cashierShift.id), {
            actual_cash: actualCashNumber,
            close_notes: closeNotes,
        });
    };

    return (
        <>
            <Head title={t('cashierShifts.shiftNumber', { id: cashierShift.id })} />

            <div className="space-y-6">
                <div>
                    <Link
                        href={route('cashier-shifts.index')}
                        className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] transition hover:text-[var(--m-accent)]"
                    >
                        <IconArrowLeft size={16} aria-hidden="true" />
                        <span>{t('cashierShifts.backToHistory')}</span>
                    </Link>
                    <PageHeader
                        title={t('cashierShifts.shiftCashierTitle', { name: cashierShift.user?.name || '-' })}
                        description={t('cashierShifts.openedAt', { date: formatDateTime(cashierShift.opened_at) })}
                        actions={
                            <>
                                {cashierShift.status !== 'open' && (
                                    <Button
                                        variant="secondary"
                                        onClick={() =>
                                            window.open(route('cashier-shifts.report', { cashierShift: cashierShift.id, type: 'z' }), '_blank')
                                        }
                                    >
                                        <IconPrinter size={18} aria-hidden="true" />
                                        <span>{t('cashierShifts.printZReport')}</span>
                                    </Button>
                                )}
                                <Badge tone={modernTone(statusMeta(cashierShiftDetailStatus, cashierShift.status, t).tone)} className="px-3 py-1.5 text-sm">
                                    {statusMeta(cashierShiftDetailStatus, cashierShift.status, t).label}
                                </Badge>
                            </>
                        }
                    />
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <StatCard title={t('cashierShifts.openingCash')} value={formatCurrency(cashierShift.opening_cash)} icon={IconWallet} />
                    <StatCard title={t('cashierShifts.expectedCash')} value={formatCurrency(cashierShift.expected_cash)} icon={IconCashBanknote} />
                    <StatCard title={t('cashierShifts.cashSales')} value={formatCurrency(cashierShift.cash_sales_total)} icon={IconReceipt} />
                    <StatCard title={t('cashierShifts.cashRefund')} value={formatCurrency(cashierShift.cash_refund_total)} icon={IconRotateClockwise2} />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                    <Card title={t('cashierShifts.shiftSummary')} bodyClassName="p-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailRow label={t('cashierShifts.cashier')} value={cashierShift.user?.name || '-'} />
                            <DetailRow label={t('cashierShifts.warehouse')} value={cashierShift.warehouse?.name || '-'} />
                            <DetailRow label={t('cashierShifts.openedBy')} value={cashierShift.opened_by?.name || '-'} />
                            <DetailRow label={t('cashierShifts.closedAt')} value={formatDateTime(cashierShift.closed_at)} />
                            <DetailRow label={t('cashierShifts.closedBy')} value={cashierShift.closed_by?.name || '-'} />
                            <DetailRow label={t('cashierShifts.totalTransactions')} value={cashierShift.transactions_count} />
                            <DetailRow label={t('cashierShifts.totalRefund')} value={cashierShift.sales_returns_count} />
                            <DetailRow label={t('cashierShifts.nonCashSales')} value={formatCurrency(cashierShift.non_cash_sales_total)} />
                            <DetailRow label={t('cashierShifts.nonCashRefund')} value={formatCurrency(cashierShift.non_cash_refund_total)} />
                        </div>

                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">{t('cashierShifts.shiftNotes')}</p>
                                <p className="mt-2 text-sm text-[var(--m-text)]">{cashierShift.notes || t('cashierShifts.noOpeningNotes')}</p>
                            </div>
                            <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-muted)]">{t('cashierShifts.closeNotes')}</p>
                                <p className="mt-2 text-sm text-[var(--m-text)]">{cashierShift.close_notes || t('cashierShifts.noClosingNotes')}</p>
                            </div>
                        </div>
                    </Card>

                    <div className="space-y-6">
                        <Card title={t('cashierShifts.cashClosing')} bodyClassName="p-5">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between rounded-xl bg-[var(--m-surface-muted)] px-4 py-3">
                                    <span className="text-sm text-[var(--m-muted)]">{t('cashierShifts.expectedCash')}</span>
                                    <span className="font-semibold text-[var(--m-text)]">{formatCurrency(cashierShift.expected_cash)}</span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-[var(--m-surface-muted)] px-4 py-3">
                                    <span className="text-sm text-[var(--m-muted)]">{t('cashierShifts.actualCash')}</span>
                                    <span className="font-semibold text-[var(--m-text)]">
                                        {cashierShift.actual_cash === null ? '-' : formatCurrency(cashierShift.actual_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-[var(--m-surface-muted)] px-4 py-3">
                                    <span className="text-sm text-[var(--m-muted)]">{t('cashierShifts.difference')}</span>
                                    <span className="font-semibold text-[var(--m-text)]">
                                        {cashierShift.cash_difference === null ? '-' : formatCurrency(cashierShift.cash_difference)}
                                    </span>
                                </div>
                            </div>
                        </Card>

                        {canCloseShift && (
                            <Card title={t('cashierShifts.closeShift')} description={t('cashierShifts.closeDescription')} bodyClassName="p-5">
                                <form onSubmit={handleCloseShift} className="space-y-4">
                                    <Field label={t('cashierShifts.actualPhysicalCash')} error={errors?.actual_cash}>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={actualCash}
                                            onChange={(event) => setActualCash(event.target.value)}
                                        />
                                    </Field>
                                    <Field label={t('cashierShifts.closeNotes')}>
                                        <Textarea
                                            rows={4}
                                            value={closeNotes}
                                            onChange={(event) => setCloseNotes(event.target.value)}
                                            placeholder={t('cashierShifts.optional')}
                                        />
                                    </Field>
                                    {difference !== null && (
                                        <div
                                            className={`rounded-xl px-4 py-3 text-sm ${
                                                difference === 0
                                                    ? 'bg-[var(--m-success-soft)] text-[var(--m-success)]'
                                                    : 'bg-[var(--m-warning-soft)] text-[var(--m-warning)]'
                                            }`}
                                        >
                                            {t('cashierShifts.closingDifference')}: {formatCurrency(difference)}
                                        </div>
                                    )}
                                    <Button type="submit">
                                        <IconCashBanknote size={18} aria-hidden="true" />
                                        <span>{t('cashierShifts.finalizeClosing')}</span>
                                    </Button>
                                </form>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;