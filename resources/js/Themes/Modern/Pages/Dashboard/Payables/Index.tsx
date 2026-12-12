import { useEffect, useState } from 'react';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import type { PayableEntity, NamedEntity, Paginated } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { IconAlertCircle, IconPlus } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import Button from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import Select from '@/Themes/Modern/Components/UI/Select';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Table from '@/Themes/Modern/Components/UI/Table';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { formatCurrency, formatDate } from '@/Utils/format';
import { payableStatus, statusMeta } from '@/Utils/status';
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

export default function PayablesIndex({
    payables,
    filters = {},
    suppliers = [],
}: {
    payables: Paginated<PayableEntity>;
    filters?: { invoice?: string; status?: string; supplier?: string };
    suppliers?: NamedEntity[];
}) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.invoice || '');
    const [status, setStatus] = useState(filters.status || '');
    const [supplierId, setSupplierId] = useState(filters.supplier || '');
    const { data, setData, post, processing, reset, errors } = useForm({
        supplier_id: '',
        document_number: '',
        total: '',
        due_date: '',
        note: '',
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const applyFilter = (event) => {
        event.preventDefault();
        router.get(
            route('payables.index'),
            { invoice: search, status, supplier: supplierId },
            { preserveScroll: true, preserveState: true },
        );
    };

    const submitCreate = (event) => {
        event.preventDefault();
        post(route('payables.store'), {
            onSuccess: () => reset(),
        });
    };

    const rows = payables?.data || [];

    return (
        <>
            <Head title={t('payables.title')} />
            <div className="space-y-6">
                <PageHeader title={t('payables.title')} description={t('payables.subtitle')} />

                <Card bodyClassName="p-4">
                    <form onSubmit={submitCreate} className="grid grid-cols-1 gap-3 md:grid-cols-5">
                        <Field label={t('suppliers.singular')}>
                            <Select value={data.supplier_id} onChange={(event) => setData('supplier_id', event.target.value)}>
                                <option value="">{t('common.labels.generalCustomer')}</option>
                                {suppliers.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label={t('payables.documentNumber')}>
                            <Input
                                value={data.document_number}
                                onChange={(event) => setData('document_number', event.target.value)}
                                placeholder={t('payables.optional')}
                            />
                        </Field>
                        <Field label={t('common.labels.total')} error={errors.total}>
                            <Input
                                type="number"
                                min="1"
                                value={data.total}
                                onChange={(event) => setData('total', event.target.value)}
                                required
                            />
                        </Field>
                        <Field label={t('payables.dueDate')}>
                            <DateInput value={data.due_date} onChange={(event) => setData('due_date', event.target.value)} />
                        </Field>
                        <div className="flex items-start pt-6">
                            <Button type="submit" loading={processing} fullWidth>
                                <IconPlus size={16} aria-hidden="true" />
                                {t('common.buttons.save')}
                            </Button>
                        </div>
                        <Field label={t('common.labels.note')} className="md:col-span-5">
                            <Textarea
                                rows={2}
                                value={data.note}
                                onChange={(event) => setData('note', event.target.value)}
                                placeholder={t('payables.additionalNotes')}
                            />
                        </Field>
                    </form>
                </Card>

                <Card bodyClassName="p-4">
                    <form
                        onSubmit={applyFilter}
                        className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
                    >
                        <Field label={t('payables.search')}>
                            <Input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('payables.searchDocument')}
                            />
                        </Field>
                        <Field label={t('suppliers.singular')}>
                            <Select value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
                                <option value="">{t('payables.allSuppliers')}</option>
                                {suppliers.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label={t('common.labels.status')}>
                            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                                <option value="">{t('common.labels.allStatus')}</option>
                                <option value="unpaid">{t('payables.statusUnpaid')}</option>
                                <option value="partial">{t('payables.statusPartial')}</option>
                                <option value="paid">{t('payables.statusPaid')}</option>
                                <option value="overdue">{t('payables.dueDate')}</option>
                            </Select>
                        </Field>
                        <Button type="submit" fullWidth>
                            {t('payables.apply')}
                        </Button>
                    </form>
                </Card>

                <Card title={t('payables.listTitle')} className="hidden sm:block" bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t('payables.document')}</Table.Th>
                                <Table.Th>{t('suppliers.singular')}</Table.Th>
                                <Table.Th className="text-right">{t('common.labels.total')}</Table.Th>
                                <Table.Th className="text-right">{t('common.labels.remaining')}</Table.Th>
                                <Table.Th className="text-right">{t('payables.dueDate')}</Table.Th>
                                <Table.Th className="text-center">{t('common.labels.status')}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {rows.length ? (
                                rows.map((item) => (
                                    <Table.Tr key={item.id}>
                                        <Table.Td>
                                            <Link
                                                href={route('payables.show', item.id)}
                                                className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent-text)]"
                                            >
                                                {item.document_number || '-'}
                                            </Link>
                                        </Table.Td>
                                        <Table.Td>{item.supplier?.name || '-'}</Table.Td>
                                        <Table.Td className="text-right">{formatCurrency(item.total)}</Table.Td>
                                        <Table.Td className="text-right">
                                            <span className="font-semibold text-[var(--m-accent-text)]">
                                                {formatCurrency(item.remaining)}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-right">{formatDate(item.due_date)}</Table.Td>
                                        <Table.Td className="text-center">
                                            <Badge tone={modernTone(statusMeta(payableStatus, item.status, t).tone)}>
                                                {statusMeta(payableStatus, item.status, t).label}
                                            </Badge>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Td colSpan={6}>
                                    <EmptyState icon={IconAlertCircle} title={t('payables.empty')} />
                                </Table.Td>
                            )}
                        </Table.Tbody>
                    </Table>
                </Card>

                <div className="flex flex-col gap-3 sm:hidden">
                    {rows.length ? (
                        rows.map((item) => (
                            <Link
                                key={item.id}
                                href={route('payables.show', item.id)}
                                className="space-y-3 rounded-2xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-4 shadow-[var(--m-shadow-soft)]"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="space-y-1">
                                        <p className="text-xs text-[var(--m-muted)]">{t('payables.document')}</p>
                                        <p className="text-base font-semibold text-[var(--m-text)]">
                                            {item.document_number || '-'}
                                        </p>
                                        <p className="text-xs text-[var(--m-muted)]">
                                            {t('common.labels.dueDateColon')} {formatDate(item.due_date)}
                                        </p>
                                    </div>
                                    <div className="space-y-2 text-right">
                                        <Badge tone={modernTone(statusMeta(payableStatus, item.status, t).tone)}>
                                            {statusMeta(payableStatus, item.status, t).label}
                                        </Badge>
                                        <p className="text-sm font-semibold text-[var(--m-text)]">
                                            {formatCurrency(item.total)}
                                        </p>
                                        <p className="text-xs text-[var(--m-accent-text)]">
                                            {t('payables.remainingAmount', { amount: formatCurrency(item.remaining) })}
                                        </p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm text-[var(--m-text)]">
                                    <div>
                                        <p className="text-xs text-[var(--m-muted)]">{t('suppliers.singular')}</p>
                                        <p className="font-medium">{item.supplier?.name || '-'}</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs text-[var(--m-muted)]">{t('common.labels.status')}</p>
                                        <p className="font-medium capitalize">{item.status}</p>
                                    </div>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <Card bodyClassName="p-6">
                            <EmptyState icon={IconAlertCircle} title={t('payables.empty')} />
                        </Card>
                    )}
                </div>
            </div>
        </>
    );
}

PayablesIndex.layout = (page) => <DashboardLayout children={page} />;