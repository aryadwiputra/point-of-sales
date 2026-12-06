import { Link } from "@inertiajs/react";
import {
    IconArrowLeft,
    IconPrinter,
    IconExternalLink,
    IconReceipt,
    IconFileInvoice,
    IconTruck,
    IconCheck,
    IconShare,
} from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import toast from "react-hot-toast";

export default function PrintToolbar({
    transaction,
    printMode,
    setPrintMode,
    onThermalPrint,
    showPaymentLink,
    showQris,
    canConfirmPayment,
    paymentMethodKey,
    paymentStatusKey,
    onOpenConfirm,
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
            <Link
                href={route("transactions.index")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
                <IconArrowLeft size={18} />
                Kembali ke kasir
            </Link>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="flex bg-slate-200 dark:bg-slate-800 rounded-xl p-1 w-full sm:w-auto">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPrintMode("invoice")}
                        className={`px-3 py-2 !h-auto !rounded-lg text-xs font-medium transition-all ${
                            printMode === "invoice"
                                ? "!bg-white dark:!bg-slate-700 !text-slate-900 dark:!text-white shadow"
                                : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                        }`}
                    >
                        <IconFileInvoice size={16} className="inline mr-1" />
                        Invoice
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPrintMode("thermal80")}
                        className={`px-3 py-2 !h-auto !rounded-lg text-xs font-medium transition-all ${
                            printMode === "thermal80"
                                ? "!bg-white dark:!bg-slate-700 !text-slate-900 dark:!text-white shadow"
                                : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                        }`}
                    >
                        <IconReceipt size={16} className="inline mr-1" />
                        Struk 80mm
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPrintMode("thermal58")}
                        className={`px-3 py-2 !h-auto !rounded-lg text-xs font-medium transition-all ${
                            printMode === "thermal58"
                                ? "!bg-white dark:!bg-slate-700 !text-slate-900 dark:!text-white shadow"
                                : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                        }`}
                    >
                        <IconReceipt size={16} className="inline mr-1" />
                        Struk 58mm
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setPrintMode("shipping")}
                        className={`px-3 py-2 !h-auto !rounded-lg text-xs font-medium transition-all ${
                            printMode === "shipping"
                                ? "!bg-white dark:!bg-slate-700 !text-slate-900 dark:!text-white shadow"
                                : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                        }`}
                    >
                        <IconTruck size={16} className="inline mr-1" />
                        Resi
                    </Button>
                </div>

                <Button
                    type="button"
                    variant="secondary"
                    onClick={onThermalPrint}
                    className="px-3 py-2.5 !h-auto rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full sm:w-auto"
                >
                    <IconPrinter size={18} />
                    Thermal
                </Button>

                {showPaymentLink && (
                    <a
                        href={transaction.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-primary-200 dark:border-primary-800 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 transition-colors w-full sm:w-auto"
                    >
                        <IconExternalLink size={18} />
                        Pembayaran
                    </a>
                )}

                {showQris && (
                    <div className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-primary-200 dark:border-primary-800 bg-primary-50/60 dark:bg-primary-950/30 w-full sm:w-auto print:hidden">
                        <img
                            src={route("transactions.qr", transaction.invoice)}
                            alt="QRIS"
                            className="w-48 h-48 rounded-lg bg-white p-2"
                        />
                        <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">
                            Scan QRIS untuk membayar
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="w-2 h-2 rounded-full bg-warning-500 animate-pulse" />
                            Menunggu pembayaran…
                        </span>
                    </div>
                )}

                <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                        const url = route("portal.transaction", [transaction.invoice, { token: transaction.access_token }]);
                        navigator.clipboard?.writeText(window.location.origin + "/" + url.replace(/^\/+/, ""));
                        toast.success("Link invoice disalin");
                    }}
                    className="px-3 py-2.5 !h-auto rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full sm:w-auto"
                >
                    <IconShare size={18} />
                    Share
                </Button>

                {paymentMethodKey === "bank_transfer" &&
                    paymentStatusKey === "pending" &&
                    canConfirmPayment && (
                        <Button
                            type="button"
                            onClick={onOpenConfirm}
                            className="px-4 py-2.5 !h-auto rounded-xl !bg-success-500 hover:!bg-success-600 text-sm font-semibold text-white transition-colors w-full sm:w-auto"
                        >
                            <IconCheck size={18} />
                            Konfirmasi Bayar
                        </Button>
                    )}

                {printMode === "invoice" && (
                    <a
                        href={route("pdf.transactions.invoice", transaction.invoice)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-sm font-semibold text-white shadow-lg shadow-primary-500/30 transition-colors w-full sm:w-auto"
                    >
                        <IconPrinter size={18} />
                        PDF Invoice
                    </a>
                )}

                {(printMode === "thermal80" || printMode === "thermal58") && (
                    <a
                        href={route("pdf.transactions.receipt", {
                            invoice: transaction.invoice,
                            size: printMode === "thermal58" ? "58" : "80",
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-sm font-semibold text-white transition-colors w-full sm:w-auto"
                    >
                        <IconPrinter size={18} />
                        PDF Struk {printMode === "thermal58" ? "58mm" : "80mm"}
                    </a>
                )}

                {printMode === "shipping" && (
                    <a
                        href={route("pdf.transactions.shipping", transaction.invoice)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white transition-colors w-full sm:w-auto"
                    >
                        <IconPrinter size={18} />
                        PDF Resi
                    </a>
                )}
            </div>
        </div>
    );
}