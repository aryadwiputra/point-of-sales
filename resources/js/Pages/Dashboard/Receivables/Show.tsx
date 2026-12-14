import { useEffect, useState, useRef } from "react";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Modal from "@/Components/UI/Modal";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import Badge from "@/Components/UI/Badge";
import {
    IconArrowLeft,
    IconCreditCard,
    IconBrandWhatsapp,
    IconCash,
    IconPrinter,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDate } from "@/Utils/format";
import { receivableStatus, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function ReceivableShow({ receivable, bankAccounts = [], approvalThreshold = 0 }) {
    const { t } = useTranslation();
    const { flash, storeProfile } = usePage().props;
    const { can } = useAuthorization();
    const [showForm, setShowForm] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const printRef = useRef(null);
    const { data, setData, post, processing, reset, errors } = useForm({
        amount: "",
        paid_at: new Date().toISOString().slice(0, 10),
        method: "cash",
        bank_account_id: "",
        note: "",
    });
    const collectionNotesForm = useForm({
        collection_notes: receivable.collection_notes || "",
    });
    const canPayReceivable = can("receivables-pay");
    const canCreateCrmCampaign = can("crm-campaigns-create");

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const shareText = t("receivables.shareText", {
        invoice: receivable.invoice,
        total: formatCurrency(receivable.total),
        remaining: formatCurrency(receivable.remaining),
    });

    const submitPayment = (e) => {
        e.preventDefault();
        post(route("receivables.pay", receivable.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    const submitCollectionNotes = (e) => {
        e.preventDefault();
        collectionNotesForm.patch(
            route("receivables.collection-notes", receivable.id),
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t("receivables.collectionNotesSaved")),
                onError: () => toast.error(t("receivables.collectionNotesFailed")),
            }
        );
    };

    return (
        <>
            <Head title={t("receivables.detailTitleDocument", { invoice: receivable.invoice })} />
            <div className="space-y-6">
                <div>
                    <div className="mb-3">
                        <Link
                            href={route("receivables.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            <IconArrowLeft size={18} />{t("common.buttons.back")}</Link>
                    </div>
                    <p className="text-xs text-slate-500">{t("common.labels.invoice")}</p>
                    <PageHeader
                        title={receivable.invoice}
                        actions={
                            <>
                                {canCreateCrmCampaign && (
                                    <Link
                                        href={route(
                                            "receivables.share-campaign",
                                            receivable.id
                                        )}
                                        method="post"
                                        as="button"
                                        className={buttonStyles({ variant: "primary" })}
                                    >
                                        <IconBrandWhatsapp size={18} />{t("receivables.campaignWA")}</Link>
                                )}
                                <a
                                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={buttonStyles({
                                        variant: "primary",
                                        className: "bg-success-500 hover:bg-success-600",
                                    })}
                                >
                                    <IconBrandWhatsapp size={18} />{t("receivables.shareWhatsApp")}</a>
                                <div>
                                    <Badge tone={statusMeta(receivableStatus, receivable.status, t).tone}>
                                        {statusMeta(receivableStatus, receivable.status, t).label}
                                    </Badge>
                                </div>
                            </>
                        }
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div
                        ref={printRef}
                        className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4 print:border-0 print:shadow-none"
                    >
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-slate-500">{t("customers.title")}</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {receivable.customer?.name || t("common.labels.generalCustomer")}
                                </p>
                                {receivable.customer?.phone && (
                                    <p className="text-xs text-slate-500">
                                        {receivable.customer.phone}
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-slate-500">{t("payables.dueDate")}</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {formatDate(receivable.due_date)}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500">{t("common.labels.total")}</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatCurrency(receivable.total)}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500">{t("payables.paid")}</p>
                                <p className="text-lg font-bold text-success-600">
                                    {formatCurrency(receivable.paid)}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-warning-50 dark:bg-warning-900/20 border border-warning-100 dark:border-warning-800">
                                <p className="text-xs text-warning-700">{t("common.labels.remaining")}</p>
                                <p className="text-lg font-bold text-warning-700">
                                    {formatCurrency(receivable.remaining)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("payables.paymentHistory")}</p>
                            {receivable.status !== "paid" && canPayReceivable && (
                                <Button onClick={() => setShowForm(!showForm)}>{t("payables.addPayment")}</Button>
                            )}
                        </div>

                        <div className="space-y-2">
                            {receivable.payments?.length ? (
                                receivable.payments.map((pay) => (
                                    <div
                                        key={pay.id}
                                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                                {formatCurrency(pay.amount)}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {pay.paid_at || "-"} • {pay.method || "metode"}
                                                {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                            </p>
                                            {pay.approval_status === "pending" && (
                                                <p className="text-xs font-medium text-warning-600 dark:text-warning-400 mt-1">
                                                    {t("receivableApprovals.pendingBadge")}
                                                </p>
                                            )}
                                            {pay.approval_status === "denied" && (
                                                <p className="text-xs font-medium text-danger-600 dark:text-danger-400 mt-1">
                                                    {t("receivableApprovals.deniedBadge")}
                                                    {pay.approval_note && ` — ${pay.approval_note}`}
                                                </p>
                                            )}
                                            {pay.note && (
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {pay.note}
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-xs text-slate-500">
                                            {pay.user?.name || "-"}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-slate-500">{t("payables.emptyPayments")}</div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 print:hidden">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white mb-3">{t("receivables.detailTitle")}</p>
                        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                            <div className="flex justify-between">
                                <span>{t("common.labels.invoice")}</span>
                                <span className="font-semibold text-slate-800 dark:text-white">
                                    {receivable.invoice}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t("payables.dueDate")}</span>
                                <span>{formatDate(receivable.due_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>{t("common.labels.status")}</span>
                                <span>
                                    <Badge tone={statusMeta(receivableStatus, receivable.status, t).tone}>
                                        {statusMeta(receivableStatus, receivable.status, t).label}
                                    </Badge>
                                </span>
                            </div>
                            {receivable.transaction_id && (
                                <div className="flex justify-between">
                                    <span>{t("receivables.transactionId")}</span>
                                    <Link
                                        href={route("transactions.print", receivable.invoice)}
                                        className="text-primary-600 font-semibold"
                                    >{t("salesReturns.view")}</Link>
                                </div>
                            )}
                        </div>

                        <form onSubmit={submitCollectionNotes} className="mt-4 space-y-3">
                            <Field
                                label={t("receivables.collectionNotes")}
                                error={collectionNotesForm.errors.collection_notes}
                            >
                                <Textarea
                                    rows={3}
                                    value={collectionNotesForm.data.collection_notes}
                                    onChange={(e) =>
                                        collectionNotesForm.setData("collection_notes", e.target.value)
                                    }
                                    placeholder={t("receivables.collectionNotesPlaceholder")}
                                />
                            </Field>
                            {collectionNotesForm.wasSuccessful && (
                                <p className="text-xs text-success-500">{t("receivables.saved")}</p>
                            )}
                            <Button
                                type="submit"
                                variant="secondary"
                                loading={collectionNotesForm.processing}
                                fullWidth
                            >
                                {collectionNotesForm.processing ? t("common.labels.saving") : t("receivables.saveNotes")}
                            </Button>
                        </form>

                        {showForm && canPayReceivable && (
                            <form onSubmit={submitPayment} className="mt-4 space-y-3">
                                {approvalThreshold > 0 && (
                                    <p className="text-xs text-warning-600 dark:text-warning-400">
                                        {t("receivableApprovals.thresholdHint", {
                                            amount: formatCurrency(approvalThreshold),
                                        })}
                                    </p>
                                )}
                                <Field label={t("salesReturns.amount")} required error={errors.amount}>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={data.amount}
                                        onChange={(e) => setData("amount", e.target.value)}
                                        required
                                    />
                                </Field>
                                <Field label={t("common.labels.paidDate")} required>
                                    <DateInput
                                        
                                        value={data.paid_at}
                                        onChange={(e) => setData("paid_at", e.target.value)}
                                        required
                                    />
                                </Field>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant={data.method === "cash" ? "primary" : "secondary"}
                                        onClick={() => setData("method", "cash")}
                                    >
                                        <IconCash size={16} />{t("payables.cash")}</Button>
                                    <Button
                                        type="button"
                                        variant={data.method === "bank_transfer" ? "primary" : "secondary"}
                                        onClick={() => setData("method", "bank_transfer")}
                                    >
                                        <IconCreditCard size={16} />{t("payables.transfer")}</Button>
                                </div>
                                {data.method === "bank_transfer" && (
                                    <Field label={t("payables.bankAccount")}>
                                        <Select
                                            value={data.bank_account_id}
                                            onChange={(e) =>
                                                setData("bank_account_id", e.target.value)
                                            }
                                        >
                                            <option value="">{t("payables.selectBankAccount")}</option>
                                            {bankAccounts.map((bank) => (
                                                <option key={bank.id} value={bank.id}>
                                                    {bank.bank_name} - {bank.account_number}
                                                </option>
                                            ))}
                                        </Select>
                                    </Field>
                                )}
                                <Field label={t("payables.notesOptional")}>
                                    <Textarea
                                        rows={2}
                                        value={data.note}
                                        onChange={(e) => setData("note", e.target.value)}
                                        placeholder={t("payables.paymentNotes")}
                                    />
                                </Field>
                                <Button type="submit" loading={processing} fullWidth>{t("payables.savePayment")}</Button>
                            </form>
                        )}

                        <div className="mt-4">
                            <div className="flex flex-col gap-2">
                                <Button
                                    variant="secondary"
                                    fullWidth
                                    className="border-transparent bg-slate-800 text-white hover:bg-slate-900"
                                    onClick={() => setShowPreview(true)}
                                >
                                    <IconPrinter size={18} />{t("payables.previewPdf")}</Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Modal
                open={showPreview}
                onClose={() => setShowPreview(false)}
                title={t("receivables.previewNota")}
                description={receivable.invoice}
                size="3xl"
            >
                <div className="mb-4 flex justify-end">
                    <a
                        href={route("pdf.receivables.show", receivable.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold"
                    >
                        <IconPrinter size={16} />{t("payables.pdfPrint")}</a>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900 p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 print-area">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden dark:border-slate-700">
                                            {storeProfile?.logo ? (
                                                <img
                                                    src={storeProfile.logo}
                                                    alt={storeProfile.name}
                                                    className="max-w-full max-h-full object-contain"
                                                />
                                            ) : (
                                                <span className="font-bold text-primary-600">
                                                    {storeProfile?.name?.[0] || "T"}
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-lg font-bold text-slate-900 dark:text-white">
                                                {storeProfile?.name}
                                            </p>
                                            {storeProfile?.address && (
                                                <p className="text-xs text-slate-500">{storeProfile.address}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500">{t("common.labels.invoice")}</p>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {receivable.invoice}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {t("common.labels.dueDateColon")} {formatDate(receivable.due_date)}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                                    <div>
                                        <p className="text-slate-500">{t("customers.title")}</p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {receivable.customer?.name || t("common.labels.generalCustomer")}
                                        </p>
                                        {receivable.customer?.phone && (
                                            <p className="text-xs text-slate-500">
                                                {receivable.customer.phone}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-slate-500">{t("common.labels.status")}</p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            <Badge tone={statusMeta(receivableStatus, receivable.status, t).tone}>
                                                {statusMeta(receivableStatus, receivable.status, t).label}
                                            </Badge>
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-3 mt-4">
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                        <p className="text-xs text-slate-500">{t("common.labels.total")}</p>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(receivable.total)}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                        <p className="text-xs text-slate-500">{t("payables.paid")}</p>
                                        <p className="text-lg font-bold text-success-600">
                                            {formatCurrency(receivable.paid)}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-warning-50 dark:bg-warning-900/20 border border-warning-100 dark:border-warning-800">
                                        <p className="text-xs text-warning-700">{t("common.labels.remaining")}</p>
                                        <p className="text-lg font-bold text-warning-700">
                                            {formatCurrency(receivable.remaining)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">{t("payables.paymentHistory")}</p>
                                    <div className="space-y-2 text-sm">
                                        {receivable.payments?.length ? (
                                            receivable.payments.map((pay) => (
                                                <div
                                                    key={pay.id}
                                                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                                >
                                                    <div>
                                                        <p className="font-semibold text-slate-800 dark:text-white">
                                                            {formatCurrency(pay.amount)}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            {formatDate(pay.paid_at)} • {pay.method || "metode"}
                                                            {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs text-slate-500">
                                                        {pay.user?.name || "-"}
                                                    </span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-xs text-slate-500">{t("payables.emptyPayments")}</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
            </Modal>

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
