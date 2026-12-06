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
    IconCash,
    IconPrinter,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDate } from "@/Utils/format";
import { payableStatus, statusMeta } from "@/Utils/status";

export default function PayableShow({ payable, bankAccounts = [] }) {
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
    const canPayPayable = can("payables-pay");

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const submitPayment = (e) => {
        e.preventDefault();
        post(route("payables.pay", payable.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowForm(false);
            },
        });
    };

    return (
        <>
            <Head title={`Hutang ${payable.document_number}`} />
            <div className="space-y-6">
                <div>
                    <div className="mb-3">
                        <Link
                            href={route("payables.index")}
                            className={buttonStyles({ variant: "secondary" })}
                        >
                            <IconArrowLeft size={18} />
                            Kembali
                        </Link>
                    </div>
                    <p className="text-xs text-slate-500">Dokumen</p>
                    <PageHeader
                        title={payable.document_number}
                        actions={
                            <Badge tone={statusMeta(payableStatus, payable.status).tone}>
                                {statusMeta(payableStatus, payable.status).label}
                            </Badge>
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
                                <p className="text-slate-500">Supplier</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {payable.supplier?.name || "-"}
                                </p>
                                {payable.supplier?.phone && (
                                    <p className="text-xs text-slate-500">
                                        {payable.supplier.phone}
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-slate-500">Jatuh Tempo</p>
                                <p className="font-semibold text-slate-800 dark:text-white">
                                    {formatDate(payable.due_date)}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500">Total</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                    {formatCurrency(payable.total)}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500">Terbayar</p>
                                <p className="text-lg font-bold text-success-600">
                                    {formatCurrency(payable.paid)}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-warning-50 dark:bg-warning-900/20 border border-warning-100 dark:border-warning-800">
                                <p className="text-xs text-warning-700">Sisa</p>
                                <p className="text-lg font-bold text-warning-700">
                                    {formatCurrency(payable.remaining)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                Riwayat Pembayaran
                            </p>
                            {payable.status !== "paid" && canPayPayable && (
                                <Button onClick={() => setShowForm(!showForm)}>
                                    Tambah Pembayaran
                                </Button>
                            )}
                        </div>

                        <div className="space-y-2">
                                        {payable.payments?.length ? (
                                            payable.payments.map((pay) => (
                                                <div
                                                    key={pay.id}
                                                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                                            {formatCurrency(pay.amount)}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            {formatDate(pay.paid_at)} • {pay.method || "metode"}
                                                            {pay.bank_account && ` • ${pay.bank_account.bank_name}`}
                                                        </p>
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
                                <div className="text-sm text-slate-500">
                                    Belum ada pembayaran.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 print:hidden">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white mb-3">
                            Detail Hutang
                        </p>
                        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                            <div className="flex justify-between">
                                <span>Nomor</span>
                                <span className="font-semibold text-slate-800 dark:text-white">
                                    {payable.document_number}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span>Jatuh Tempo</span>
                                <span>{formatDate(payable.due_date)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Status</span>
                                <span>
                                    <Badge tone={statusMeta(payableStatus, payable.status).tone}>
                                        {statusMeta(payableStatus, payable.status).label}
                                    </Badge>
                                </span>
                            </div>
                        </div>

                        {showForm && canPayPayable && (
                            <form onSubmit={submitPayment} className="mt-4 space-y-3">
                                <Field label="Nominal" required error={errors.amount}>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={data.amount}
                                        onChange={(e) => setData("amount", e.target.value)}
                                        required
                                    />
                                </Field>
                                <Field label="Tanggal Bayar" required>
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
                                        <IconCash size={16} />
                                        Tunai
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={data.method === "bank_transfer" ? "primary" : "secondary"}
                                        onClick={() => setData("method", "bank_transfer")}
                                    >
                                        <IconCreditCard size={16} />
                                        Transfer
                                    </Button>
                                </div>
                                {data.method === "bank_transfer" && (
                                    <Field label="Rekening">
                                        <Select
                                            value={data.bank_account_id}
                                            onChange={(e) =>
                                                setData("bank_account_id", e.target.value)
                                            }
                                        >
                                            <option value="">Pilih rekening</option>
                                            {bankAccounts.map((bank) => (
                                                <option key={bank.id} value={bank.id}>
                                                    {bank.bank_name} - {bank.account_number}
                                                </option>
                                            ))}
                                        </Select>
                                    </Field>
                                )}
                                <Field label="Catatan (opsional)">
                                    <Textarea
                                        rows={2}
                                        value={data.note}
                                        onChange={(e) => setData("note", e.target.value)}
                                        placeholder="Catatan pembayaran"
                                    />
                                </Field>
                                <Button type="submit" loading={processing} fullWidth>
                                    Simpan Pembayaran
                                </Button>
                            </form>
                        )}

                        <div className="mt-4">
                            <Button
                                variant="secondary"
                                fullWidth
                                className="border-transparent bg-slate-800 text-white hover:bg-slate-900"
                                onClick={() => setShowPreview(true)}
                            >
                                <IconPrinter size={18} />
                                Preview / PDF
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <Modal
                open={showPreview}
                onClose={() => setShowPreview(false)}
                title="Preview Hutang"
                description={payable.document_number}
                size="3xl"
            >
                <div className="mb-4 flex justify-end">
                    <a
                        href={route("pdf.payables.show", payable.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold"
                    >
                        <IconPrinter size={16} />
                        PDF / Cetak
                    </a>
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
                                        <p className="text-xs text-slate-500">Dokumen</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                    {payable.document_number}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Jatuh tempo: {formatDate(payable.due_date)}
                                </p>
                            </div>
                        </div>

                                <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                                    <div>
                                        <p className="text-slate-500">Supplier</p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            {payable.supplier?.name || "-"}
                                        </p>
                                        {payable.supplier?.phone && (
                                            <p className="text-xs text-slate-500">
                                                {payable.supplier.phone}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-slate-500">Status</p>
                                        <p className="font-semibold text-slate-800 dark:text-white">
                                            <Badge tone={statusMeta(payableStatus, payable.status).tone}>
                                                {statusMeta(payableStatus, payable.status).label}
                                            </Badge>
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-3 mt-4">
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                        <p className="text-xs text-slate-500">Total</p>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(payable.total)}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                        <p className="text-xs text-slate-500">Terbayar</p>
                                        <p className="text-lg font-bold text-success-600">
                                            {formatCurrency(payable.paid)}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-warning-50 dark:bg-warning-900/20 border border-warning-100 dark:border-warning-800">
                                        <p className="text-xs text-warning-700">Sisa</p>
                                        <p className="text-lg font-bold text-warning-700">
                                            {formatCurrency(payable.remaining)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                                        Riwayat Pembayaran
                                    </p>
                                    <div className="space-y-2 text-sm">
                                        {payable.payments?.length ? (
                                            payable.payments.map((pay) => (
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
                                            <div className="text-xs text-slate-500">
                                                Belum ada pembayaran.
                                            </div>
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

PayableShow.layout = (page) => <DashboardLayout children={page} />;
