import { useMemo, useRef, useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import StatCard from '@/Themes/Modern/Components/UI/StatCard';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import { modernTone } from '@/Utils/modernTone';
import { cashierShiftStatus, statusMeta } from '@/Utils/status';
import { formatCurrency, formatDateTime } from '@/Utils/format';
import { useAuthorization } from '@/Utils/authorization';
import {
    IconCashBanknote,
    IconClockHour4,
    IconEye,
    IconPrinter,
    IconUser,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

export default function Index({
    shifts,
    filters,
    cashiers = [],
    activeShift = null,
    warehouses = [],
}) {
    const { t } = useTranslation();
    const { errors } = usePage().props;
    const { can } = useAuthorization();
    const [openingCash, setOpeningCash] = useState('');
    const [notes, setNotes] = useState('');
    const [warehouseId, setWarehouseId] = useState(warehouses.length > 0 ? warehouses[0].id : '');
    const [cashModal, setCashModal] = useState(null);
    const [cashAmount, setCashAmount] = useState('');
    const [cashNote, setCashNote] = useState('');
    const cashAmountRef = useRef(null);
    const canOpenShift = can('cashier-shifts-open');

    const currentFilters = useMemo(
        () => ({
            cashier_id: filters?.cashier_id || '',
            status: filters?.status || '',
            opened_from: filters?.opened_from || '',
            opened_to: filters?.opened_to || '',
        }),
        [filters],
    );

    const handleFilterChange = (key, value) => {
        router.get(route('cashier-shifts.index'), { ...currentFilters, [key]: value }, { preserveState: true, replace: true });
    };

    const handleOpenShift = (event) => {
        event.preventDefault();

        const payload: { opening_cash: number; notes: string; warehouse_id?: number } = {
            opening_cash: Number(openingCash || 0),
            notes,
        };
        if (warehouseId) {
            payload.warehouse_id = Number(warehouseId);
        }

        router.post(route('cashier-shifts.store'), payload);
    };

    const handleCashMovement = (event) => {
        event.preventDefault();

        router.post(
            route('cashier-shifts.cash-movements.store', activeShift.id),
            {
                type: cashModal,
                amount: Number(cashAmount || 0),
                note: cashNote,
            },
            {
                onSuccess: () => {
                    setCashModal(null);
                    setCashAmount('');
                    setCashNote('');
                },
            },
        );
    };

    return (
        <>
            <Head title={t('cashierShifts.pageTitle')} />

            <div className="space-y-6">
                <div data-tour="shifts-header">
                    <PageHeader
                        title={t('cashierShifts.pageTitle')}
                        description={t('cashierShifts.subtitle')}
                        actions={
                            activeShift && (
                                <Link href={route('cashier-shifts.show', activeShift.id)} className={buttonStyles({ variant: 'primary' })}>
                                    <IconEye size={18} aria-hidden="true" />
                                    <span>{t('cashierShifts.viewActiveShift')}</span>
                                </Link>
                            )
                        }
                    />
                </div>

                {!activeShift && canOpenShift && (
                    <div data-tour="shifts-open">
                        <Card title={t('cashierShifts.openNewShift')} description={t('cashierShifts.activeShiftRequired')} bodyClassName="p-5">
                            <form onSubmit={handleOpenShift} className="grid gap-4 md:grid-cols-4">
                                <Field label={t('cashierShifts.openingCash')} error={errors?.opening_cash}>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={openingCash}
                                        onChange={(event) => setOpeningCash(event.target.value)}
                                        placeholder="0"
                                    />
                                </Field>
                                <Field label={t('cashierShifts.warehouse')}>
                                    <Select value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>
                                        {warehouses.map((warehouse) => (
                                            <option key={warehouse.id} value={warehouse.id}>
                                                {warehouse.code} — {warehouse.name}
                                            </option>
                                        ))}
                                    </Select>
                                </Field>
                                <Field label={t('cashierShifts.notes')} className="md:col-span-2">
                                    <Input
                                        type="text"
                                        value={notes}
                                        onChange={(event) => setNotes(event.target.value)}
                                        placeholder={t('cashierShifts.optional')}
                                    />
                                </Field>
                                <div className="md:col-span-4">
                                    <Button type="submit">
                                        <IconCashBanknote size={18} aria-hidden="true" />
                                        <span>{t('cashierShifts.openShift')}</span>
                                    </Button>
                                </div>
                            </form>
                        </Card>
                    </div>
                )}

                {activeShift && (
                    <div data-tour="shifts-active" className="grid gap-4 md:grid-cols-4">
                        <Card bodyClassName="p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--m-success)]">{t('cashierShifts.activeShift')}</p>
                            <p className="mt-2 truncate text-lg font-semibold text-[var(--m-text)]">{activeShift.user?.name}</p>
                            <p className="mt-1 text-sm text-[var(--m-muted)]">
                                {activeShift.warehouse?.name || formatDateTime(activeShift.opened_at, { dateStyle: 'medium', timeStyle: 'short' })}
                            </p>
                            {activeShift.warehouse && (
                                <p className="text-xs text-[var(--m-faint)]">{activeShift.warehouse.code}</p>
                            )}
                        </Card>
                        <StatCard title={t('cashierShifts.openingCash')} value={formatCurrency(activeShift.opening_cash)} />
                        <StatCard title={t('cashierShifts.expectedCash')} value={formatCurrency(activeShift.expected_cash)} />
                        <StatCard title={t('cashierShifts.totalTransactions')} value={activeShift.transactions_count} />
                        <div className="flex flex-wrap items-center justify-end gap-2 md:col-span-4">
                            <Button
                                variant="secondary"
                                onClick={() =>
                                    window.open(route('cashier-shifts.report', { cashierShift: activeShift.id, type: 'x' }), '_blank')
                                }
                            >
                                <IconPrinter size={18} aria-hidden="true" />
                                <span>{t('cashierShifts.printXReport')}</span>
                            </Button>
                            <Button variant="secondary" onClick={() => setCashModal('in')}>
                                <IconCashBanknote size={18} aria-hidden="true" />
                                <span>{t('cashierShifts.cashIn')}</span>
                            </Button>
                            <Button variant="secondary" onClick={() => setCashModal('out')}>
                                <IconCashBanknote size={18} aria-hidden="true" />
                                <span>{t('cashierShifts.cashOut')}</span>
                            </Button>
                        </div>
                    </div>
                )}

                <DialogShell
                    open={Boolean(cashModal)}
                    onClose={() => setCashModal(null)}
                    title={cashModal === 'in' ? t('cashierShifts.recordCashIn') : t('cashierShifts.recordCashOut')}
                    size="sm"
                >
                    <form onSubmit={handleCashMovement} className="space-y-3">
                        <Field label={t('cashierShifts.amount')} required>
                            <Input
                                type="number"
                                min="1"
                                value={cashAmount}
                                onChange={(event) => setCashAmount(event.target.value)}
                                placeholder="0"
                                required
                                ref={cashAmountRef}
                            />
                        </Field>
                        <Field label={t('cashierShifts.descriptionOptional')}>
                            <Input
                                type="text"
                                value={cashNote}
                                onChange={(event) => setCashNote(event.target.value)}
                                placeholder={cashModal === 'in' ? t('cashierShifts.cashInPlaceholder') : t('cashierShifts.cashOutPlaceholder')}
                                maxLength={255}
                            />
                        </Field>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button variant="secondary" onClick={() => setCashModal(null)}>
                                {t('common.buttons.cancel')}
                            </Button>
                            <Button type="submit" variant={cashModal === 'in' ? 'primary' : 'danger'}>
                                {t('common.buttons.save')}
                            </Button>
                        </div>
                    </form>
                </DialogShell>

                <div data-tour="shifts-filters">
                    <Card bodyClassName="grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
                        {cashiers.length > 1 ? (
                            <Field label={t('cashierShifts.cashier')}>
                                <Select
                                    value={currentFilters.cashier_id}
                                    onChange={(event) => handleFilterChange('cashier_id', event.target.value)}
                                    className="h-11"
                                >
                                    <option value="">{t('cashierShifts.allCashiers')}</option>
                                    {cashiers.map((cashier) => (
                                        <option key={cashier.id} value={cashier.id}>
                                            {cashier.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        ) : (
                            <div className="flex h-11 items-center rounded-xl border border-[var(--m-border-strong)] bg-[var(--m-surface-muted)] px-4 text-sm text-[var(--m-muted)]">
                                <IconUser size={18} className="mr-2" aria-hidden="true" />
                                {cashiers[0]?.name || t('common.labels.system')}
                            </div>
                        )}
                        <Field label={t('cashierShifts.status')}>
                            <Select
                                value={currentFilters.status}
                                onChange={(event) => handleFilterChange('status', event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t('cashierShifts.statusAll')}</option>
                                <option value="open">{t('cashierShifts.statusOpen')}</option>
                                <option value="closed">{t('cashierShifts.statusClosed')}</option>
                                <option value="force_closed">{t('cashierShifts.statusForceClosed')}</option>
                            </Select>
                        </Field>
                        <Field label={t('cashierShifts.fromDate')}>
                            <DateInput
                                value={currentFilters.opened_from}
                                onChange={(event) => handleFilterChange('opened_from', event.target.value)}
                            />
                        </Field>
                        <Field label={t('cashierShifts.toDate')}>
                            <DateInput
                                value={currentFilters.opened_to}
                                onChange={(event) => handleFilterChange('opened_to', event.target.value)}
                            />
                        </Field>
                    </Card>
                </div>

                <div data-tour="shifts-history">
                    <Card title={t('cashierShifts.historyTitle')} bodyClassName="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t('cashierShifts.cashier')}</Table.Th>
                                        <Table.Th>{t('cashierShifts.status')}</Table.Th>
                                        <Table.Th>{t('cashierShifts.open')}</Table.Th>
                                        <Table.Th>{t('cashierShifts.close')}</Table.Th>
                                        <Table.Th>{t('cashierShifts.expectedCash')}</Table.Th>
                                        <Table.Th>{t('cashierShifts.difference')}</Table.Th>
                                        <Table.Th className="w-24 text-center">{t('common.labels.action')}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {shifts.data.length > 0 ? (
                                        shifts.data.map((shift) => {
                                            const status = statusMeta(cashierShiftStatus, shift.status, t);

                                            return (
                                                <Table.Tr key={shift.id}>
                                                    <Table.Td>
                                                        <p className="font-semibold text-[var(--m-text)]">{shift.user?.name || '-'}</p>
                                                        <p className="text-xs text-[var(--m-muted)]">
                                                            {t('cashierShifts.openingCash')} {formatCurrency(shift.opening_cash)}
                                                        </p>
                                                    </Table.Td>
                                                    <Table.Td>
                                                        <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                                    </Table.Td>
                                                    <Table.Td>{formatDateTime(shift.opened_at, { dateStyle: 'medium', timeStyle: 'short' })}</Table.Td>
                                                    <Table.Td>{formatDateTime(shift.closed_at, { dateStyle: 'medium', timeStyle: 'short' })}</Table.Td>
                                                    <Table.Td>{formatCurrency(shift.expected_cash)}</Table.Td>
                                                    <Table.Td>{shift.cash_difference === null ? '-' : formatCurrency(shift.cash_difference)}</Table.Td>
                                                    <Table.Td className="text-center">
                                                        <Link
                                                            href={route('cashier-shifts.show', shift.id)}
                                                            aria-label={t('cashierShifts.viewShift')}
                                                            className={buttonStyles({ variant: 'secondary', size: 'sm', iconOnly: true })}
                                                        >
                                                            <IconEye size={18} aria-hidden="true" />
                                                        </Link>
                                                    </Table.Td>
                                                </Table.Tr>
                                            );
                                        })
                                    ) : (
                                        <Table.Tr>
                                            <Table.Td colSpan={7}>
                                                <EmptyState icon={IconClockHour4} title={t('cashierShifts.empty')} />
                                            </Table.Td>
                                        </Table.Tr>
                                    )}
                                </Table.Tbody>
                            </Table>
                        </div>
                    </Card>
                </div>

                {shifts.last_page > 1 && <Pagination links={shifts.links} perPage={shifts.per_page} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;