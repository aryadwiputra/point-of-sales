import { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import Button, { buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import Select from '@/Themes/Modern/Components/UI/Select';
import Textarea from '@/Themes/Modern/Components/UI/Textarea';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import { IconArrowLeft, IconCreditCard, IconCash, IconPrinter } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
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

export default function PayableShow({ payable, bankAccounts = [] }) {
    const { t } = useTranslation();
    const { flash, storeProfile } = usePage().props;
    const { can } = useAuthorization();
    const [showForm, setShowForm] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const printRef = useRef(null);
    const { data, setData, post, processing, reset, errors } = useForm({
        amount: '',
        paid_at: new Date().toISOString().slice(0, 10),
        method: 'cash',
        bank_account_id: '',
        note: '',
    });
    const canPayPayable = can('payables-pay');

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const submitPayment = (event) => {
        event.preventDefault();
        post(route('payables.pay', payable.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    const status = statusMeta(payableStatus, payable.status, t);

    return (
        <>
            <Head title={t('payables.detailTitleDocument', { document: payable.document_number })} />
            <div className="space-y-6">
                <div>
                    <div className="mb-3">
                        <Link href={route('payables.index')} className={buttonStyles({ variant: 'secondary' })}>
                            <IconArrowLeft size={18} aria-hidden="true" />
                            {t('common.buttons.back')}
                        </Link>
                    </div>
                    <p className="text-xs text-[var(--m-muted)]">{t('payables.document')}</p>
                    <PageHeader
                        title={payable.document_number}
                        actions={
                            <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                        }
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Card ref={printRef} className="lg:col-span-2" bodyClassName="p-4 space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-[var(--m-muted)]">{t('suppliers.singular')}</p>
                                <p className="font-semibold text-[var(--m-text)]">{payable.supplier?.name || '-'}</p>
                                {payable.supplier?.phone && (
                                    <p className="text-xs text-[var(--m-muted)]">{payable.supplier.phone}</p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-[var(--m-muted)]">{t('payables.dueDate')}</p>
                                <p className="font-semibold text-[var(--m-text)]">{formatDate(payable.due_date)}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('common.labels.total')}</p>
                                <p className="text-lg font-bold text-[var(--m-text)]">{formatCurrency(payable.total)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('payables.paid')}</p>
                                <p className="text-lg font-bold text-[var(--m-success)]">{formatCurrency(payable.paid)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-warning)] bg-[var(--m-warning-soft)] p-3">
                                <p className="text-xs text-[var(--m-warning)]">{t('common.labels.remaining')}</p>
                                <p className="text-lg font-bold text-[var(--m-warning)]">{formatCurrency(payable.remaining)}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-[var(--m-text)]">{t('payables.paymentHistory')}</p>
                            {payable.status !== 'paid' && canPayPayable && (
                                <Button onClick={() => setShowForm(!showForm)}>{t('payables.addPayment')}</Button>
                            )}
                        </div>

                        <div className="space-y-2">
                            {payable.payments?.length ? (
                                payable.payments.map((pay) => (
                                    <div
                                        key={pay.id}
                                        className="flex items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-[var(--m-text)]">
                                                {formatCurrency(pay.amount)}
                                            </p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {formatDate(pay.paid_at)} • {pay.method || 'metode'}
                                                {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                            </p>
                                            {pay.note && (
                                                <p className="mt-1 text-xs text-[var(--m-muted)]">{pay.note}</p>
                                            )}
                                        </div>
                                        <span className="text-xs text-[var(--m-muted)]">{pay.user?.name || '-'}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-[var(--m-muted)]">{t('payables.emptyPayments')}</div>
                            )}
                        </div>
                    </Card>

                    <Card title={t('payables.detailTitle')} className="print:hidden">
                        <div className="space-y-2 text-sm text-[var(--m-muted)]">
                            <div className="flex justify-between">
                                <span>{t('payables.number')}</span>
                                <span className="font-semibold text-[var(--m-text)]">{payable.document_number}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('payables.dueDate')}</span>
                                <span>{formatDate(payable.due_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('common.labels.status')}</span>
                                <span>
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </span>
                            </div>
                        </div>

                        {showForm && canPayPayable && (
                            <form onSubmit={submitPayment} className="mt-4 space-y-3">
                                <Field label={t('salesReturns.amount')} error={errors.amount}>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={data.amount}
                                        onChange={(event) => setData('amount', event.target.value)}
                                        required
                                    />
                                </Field>
                                <Field label={t('common.labels.paidDate')}>
                                    <DateInput value={data.paid_at} onChange={(event) => setData('paid_at', event.target.value)} required />
                                </Field>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant={data.method === 'cash' ? 'primary' : 'secondary'}
                                        onClick={() => setData('method', 'cash')}
                                    >
                                        <IconCash size={16} aria-hidden="true" />
                                        {t('payables.cash')}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={data.method === 'bank_transfer' ? 'primary' : 'secondary'}
                                        onClick={() => setData('method', 'bank_transfer')}
                                    >
                                        <IconCreditCard size={16} aria-hidden="true" />
                                        {t('payables.transfer')}
                                    </Button>
                                </div>
                                {data.method === 'bank_transfer' && (
                                    <Field label={t('payables.bankAccount')}>
                                        <Select
                                            value={data.bank_account_id}
                                            onChange={(event) => setData('bank_account_id', event.target.value)}
                                        >
                                            <option value="">{t('payables.selectBankAccount')}</option>
                                            {bankAccounts.map((bank) => (
                                                <option key={bank.id} value={bank.id}>
                                                    {bank.bank_name} - {bank.account_number}
                                                </option>
                                            ))}
                                        </Select>
                                    </Field>
                                )}
                                <Field label={t('payables.notesOptional')}>
                                    <Textarea
                                        rows={2}
                                        value={data.note}
                                        onChange={(event) => setData('note', event.target.value)}
                                        placeholder={t('payables.paymentNotes')}
                                    />
                                </Field>
                                <Button type="submit" loading={processing} fullWidth>
                                    {t('payables.savePayment')}
                                </Button>
                            </form>
                        )}

                        <div className="mt-4">
                            <Button variant="secondary" fullWidth onClick={() => setShowPreview(true)}>
                                <IconPrinter size={18} aria-hidden="true" />
                                {t('payables.previewPdf')}
                            </Button>
                        </div>
                    </Card>
                </div>
            </div>

            <DialogShell
                open={showPreview}
                onClose={() => setShowPreview(false)}
                title={t('payables.previewPayable')}
                description={payable.document_number}
                size="xl"
            >
                <div className="mb-4 flex justify-end">
                    <a
                        href={route('pdf.payables.show', payable.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonStyles({ size: 'sm' })}
                    >
                        <IconPrinter size={16} aria-hidden="true" />
                        {t('payables.pdfPrint')}
                    </a>
                </div>
                <div className="p-4">
                    <div className="print-area rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-[var(--m-border)]">
                                    {storeProfile?.logo ? (
                                        <img
                                            src={storeProfile.logo}
                                            alt={storeProfile.name}
                                            className="max-h-full max-w-full object-contain"
                                        />
                                    ) : (
                                        <span className="font-bold text-[var(--m-accent-text)]">
                                            {storeProfile?.name?.[0] || 'T'}
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <p className="text-lg font-bold text-[var(--m-text)]">{storeProfile?.name}</p>
                                    {storeProfile?.address && (
                                        <p className="text-xs text-[var(--m-muted)]">{storeProfile.address}</p>
                                    )}
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-[var(--m-muted)]">{t('payables.document')}</p>
                                <p className="text-lg font-bold text-[var(--m-text)]">{payable.document_number}</p>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {t('common.labels.dueDateColon')} {formatDate(payable.due_date)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-[var(--m-muted)]">{t('suppliers.singular')}</p>
                                <p className="font-semibold text-[var(--m-text)]">{payable.supplier?.name || '-'}</p>
                                {payable.supplier?.phone && (
                                    <p className="text-xs text-[var(--m-muted)]">{payable.supplier.phone}</p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-[var(--m-muted)]">{t('common.labels.status')}</p>
                                <p className="font-semibold text-[var(--m-text)]">
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('common.labels.total')}</p>
                                <p className="text-lg font-bold text-[var(--m-text)]">{formatCurrency(payable.total)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('payables.paid')}</p>
                                <p className="text-lg font-bold text-[var(--m-success)]">{formatCurrency(payable.paid)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-warning)] bg-[var(--m-warning-soft)] p-3">
                                <p className="text-xs text-[var(--m-warning)]">{t('common.labels.remaining')}</p>
                                <p className="text-lg font-bold text-[var(--m-warning)]">{formatCurrency(payable.remaining)}</p>
                            </div>
                        </div>

                        <div className="mt-4">
                            <p className="mb-2 text-sm font-semibold text-[var(--m-text)]">{t('payables.paymentHistory')}</p>
                            <div className="space-y-2 text-sm">
                                {payable.payments?.length ? (
                                    payable.payments.map((pay) => (
                                        <div
                                            key={pay.id}
                                            className="flex items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3"
                                        >
                                            <div>
                                                <p className="font-semibold text-[var(--m-text)]">{formatCurrency(pay.amount)}</p>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {formatDate(pay.paid_at)} • {pay.method || 'metode'}
                                                    {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                                </p>
                                            </div>
                                            <span className="text-xs text-[var(--m-muted)]">{pay.user?.name || '-'}</span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-xs text-[var(--m-muted)]">{t('payables.emptyPayments')}</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </DialogShell>

            <style>{`
                @media print {
                    body * { visibility: hidden; }
                    .print-area, .print-area * { visibility: visible; }
                    .print-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                    }
                }
            `}</style>
        </>
    );
}

PayableShow.layout = (page) => <DashboardLayout children={page} />;