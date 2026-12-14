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
import { IconArrowLeft, IconCreditCard, IconBrandWhatsapp, IconCash, IconPrinter } from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useAuthorization } from '@/Utils/authorization';
import { formatCurrency, formatDate } from '@/Utils/format';
import { receivableStatus, statusMeta } from '@/Utils/status';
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

export default function ReceivableShow({ receivable, bankAccounts = [], approvalThreshold = 0 }) {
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
    const collectionNotesForm = useForm({
        collection_notes: receivable.collection_notes || '',
    });
    const canPayReceivable = can('receivables-pay');
    const canCreateCrmCampaign = can('crm-campaigns-create');

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const shareText = t('receivables.shareText', {
        invoice: receivable.invoice,
        total: formatCurrency(receivable.total),
        remaining: formatCurrency(receivable.remaining),
    });

    const submitPayment = (event) => {
        event.preventDefault();
        post(route('receivables.pay', receivable.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    const submitCollectionNotes = (event) => {
        event.preventDefault();
        collectionNotesForm.patch(route('receivables.collection-notes', receivable.id), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('receivables.collectionNotesSaved')),
            onError: () => toast.error(t('receivables.collectionNotesFailed')),
        });
    };

    const status = statusMeta(receivableStatus, receivable.status, t);

    return (
        <>
            <Head title={t('receivables.detailTitleDocument', { invoice: receivable.invoice })} />
            <div className="space-y-6">
                <div>
                    <div className="mb-3">
                        <Link href={route('receivables.index')} className={buttonStyles({ variant: 'secondary' })}>
                            <IconArrowLeft size={18} aria-hidden="true" />
                            {t('common.buttons.back')}
                        </Link>
                    </div>
                    <p className="text-xs text-[var(--m-muted)]">{t('common.labels.invoice')}</p>
                    <PageHeader
                        title={receivable.invoice}
                        actions={
                            <>
                                {canCreateCrmCampaign && (
                                    <Link
                                        href={route('receivables.share-campaign', receivable.id)}
                                        method="post"
                                        as="button"
                                        className={buttonStyles()}
                                    >
                                        <IconBrandWhatsapp size={18} aria-hidden="true" />
                                        {t('receivables.campaignWA')}
                                    </Link>
                                )}
                                <a
                                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={buttonStyles({ className: 'bg-[var(--m-success)] text-white hover:opacity-90' })}
                                >
                                    <IconBrandWhatsapp size={18} aria-hidden="true" />
                                    {t('receivables.shareWhatsApp')}
                                </a>
                                <div>
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </div>
                            </>
                        }
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Card ref={printRef} className="lg:col-span-2" bodyClassName="p-4 space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-[var(--m-muted)]">{t('customers.title')}</p>
                                <p className="font-semibold text-[var(--m-text)]">
                                    {receivable.customer?.name || t('common.labels.generalCustomer')}
                                </p>
                                {receivable.customer?.phone && (
                                    <p className="text-xs text-[var(--m-muted)]">{receivable.customer.phone}</p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-[var(--m-muted)]">{t('payables.dueDate')}</p>
                                <p className="font-semibold text-[var(--m-text)]">{formatDate(receivable.due_date)}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('common.labels.total')}</p>
                                <p className="text-lg font-bold text-[var(--m-text)]">{formatCurrency(receivable.total)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('payables.paid')}</p>
                                <p className="text-lg font-bold text-[var(--m-success)]">{formatCurrency(receivable.paid)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-warning)] bg-[var(--m-warning-soft)] p-3">
                                <p className="text-xs text-[var(--m-warning)]">{t('common.labels.remaining')}</p>
                                <p className="text-lg font-bold text-[var(--m-warning)]">{formatCurrency(receivable.remaining)}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-[var(--m-text)]">{t('payables.paymentHistory')}</p>
                            {receivable.status !== 'paid' && canPayReceivable && (
                                <Button onClick={() => setShowForm(!showForm)}>{t('payables.addPayment')}</Button>
                            )}
                        </div>

                        <div className="space-y-2">
                            {receivable.payments?.length ? (
                                receivable.payments.map((pay) => (
                                    <div
                                        key={pay.id}
                                        className="flex items-center justify-between rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-[var(--m-text)]">{formatCurrency(pay.amount)}</p>
                                            <p className="text-xs text-[var(--m-muted)]">
                                                {pay.paid_at || '-'} • {pay.method || 'metode'}
                                                {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                            </p>
                                            {pay.approval_status === 'pending' && (
                                                <p className="mt-1 text-xs font-medium text-[var(--m-warning)]">
                                                    {t('receivableApprovals.pendingBadge')}
                                                </p>
                                            )}
                                            {pay.approval_status === 'denied' && (
                                                <p className="mt-1 text-xs font-medium text-[var(--m-danger)]">
                                                    {t('receivableApprovals.deniedBadge')}
                                                    {pay.approval_note && ` — ${pay.approval_note}`}
                                                </p>
                                            )}
                                            {pay.note && <p className="mt-1 text-xs text-[var(--m-muted)]">{pay.note}</p>}
                                        </div>
                                        <span className="text-xs text-[var(--m-muted)]">{pay.user?.name || '-'}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-[var(--m-muted)]">{t('payables.emptyPayments')}</div>
                            )}
                        </div>
                    </Card>

                    <Card title={t('receivables.detailTitle')} className="print:hidden">
                        <div className="space-y-2 text-sm text-[var(--m-muted)]">
                            <div className="flex justify-between">
                                <span>{t('common.labels.invoice')}</span>
                                <span className="font-semibold text-[var(--m-text)]">{receivable.invoice}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('payables.dueDate')}</span>
                                <span>{formatDate(receivable.due_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t('common.labels.status')}</span>
                                <span>
                                    <Badge tone={modernTone(status.tone)}>{status.label}</Badge>
                                </span>
                            </div>
                            {receivable.transaction_id && (
                                <div className="flex justify-between">
                                    <span>{t('receivables.transactionId')}</span>
                                    <Link href={route('transactions.print', receivable.invoice)} className="font-semibold text-[var(--m-accent-text)]">
                                        {t('salesReturns.view')}
                                    </Link>
                                </div>
                            )}
                        </div>

                        <form onSubmit={submitCollectionNotes} className="mt-4 space-y-3">
                            <Field label={t('receivables.collectionNotes')} error={collectionNotesForm.errors.collection_notes}>
                                <Textarea
                                    rows={3}
                                    value={collectionNotesForm.data.collection_notes}
                                    onChange={(event) => collectionNotesForm.setData('collection_notes', event.target.value)}
                                    placeholder={t('receivables.collectionNotesPlaceholder')}
                                />
                            </Field>
                            {collectionNotesForm.wasSuccessful && (
                                <p className="text-xs text-[var(--m-success)]">{t('receivables.saved')}</p>
                            )}
                            <Button type="submit" variant="secondary" loading={collectionNotesForm.processing} fullWidth>
                                {collectionNotesForm.processing ? t('common.labels.saving') : t('receivables.saveNotes')}
                            </Button>
                        </form>

                        {showForm && canPayReceivable && (
                            <form onSubmit={submitPayment} className="mt-4 space-y-3">
                                {approvalThreshold > 0 && (
                                    <p className="text-xs text-[var(--m-warning)]">
                                        {t('receivableApprovals.thresholdHint', {
                                            amount: formatCurrency(approvalThreshold),
                                        })}
                                    </p>
                                )}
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
                title={t('receivables.previewNota')}
                description={receivable.invoice}
                size="xl"
            >
                <div className="mb-4 flex justify-end">
                    <a
                        href={route('pdf.receivables.show', receivable.id)}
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
                                <p className="text-xs text-[var(--m-muted)]">{t('common.labels.invoice')}</p>
                                <p className="text-lg font-bold text-[var(--m-text)]">{receivable.invoice}</p>
                                <p className="text-xs text-[var(--m-muted)]">
                                    {t('common.labels.dueDateColon')} {formatDate(receivable.due_date)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-[var(--m-muted)]">{t('customers.title')}</p>
                                <p className="font-semibold text-[var(--m-text)]">
                                    {receivable.customer?.name || t('common.labels.generalCustomer')}
                                </p>
                                {receivable.customer?.phone && (
                                    <p className="text-xs text-[var(--m-muted)]">{receivable.customer.phone}</p>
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
                                <p className="text-lg font-bold text-[var(--m-text)]">{formatCurrency(receivable.total)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-muted)] p-3">
                                <p className="text-xs text-[var(--m-muted)]">{t('payables.paid')}</p>
                                <p className="text-lg font-bold text-[var(--m-success)]">{formatCurrency(receivable.paid)}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--m-warning)] bg-[var(--m-warning-soft)] p-3">
                                <p className="text-xs text-[var(--m-warning)]">{t('common.labels.remaining')}</p>
                                <p className="text-lg font-bold text-[var(--m-warning)]">{formatCurrency(receivable.remaining)}</p>
                            </div>
                        </div>

                        <div className="mt-4">
                            <p className="mb-2 text-sm font-semibold text-[var(--m-text)]">{t('payables.paymentHistory')}</p>
                            <div className="space-y-2 text-sm">
                                {receivable.payments?.length ? (
                                    receivable.payments.map((pay) => (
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
                                                {pay.approval_status === 'pending' && (
                                                    <p className="mt-1 text-xs font-medium text-[var(--m-warning)]">
                                                        {t('receivableApprovals.pendingBadge')}
                                                    </p>
                                                )}
                                                {pay.approval_status === 'denied' && (
                                                    <p className="mt-1 text-xs font-medium text-[var(--m-danger)]">
                                                        {t('receivableApprovals.deniedBadge')}
                                                        {pay.approval_note && ` — ${pay.approval_note}`}
                                                    </p>
                                                )}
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

ReceivableShow.layout = (page) => <DashboardLayout children={page} />;