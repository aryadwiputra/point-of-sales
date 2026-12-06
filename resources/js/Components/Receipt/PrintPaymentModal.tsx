import {
    IconBuildingBank,
    IconCheck,
    IconAlertCircle,
} from "@tabler/icons-react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import { formatCurrency } from "@/Utils/format";

export default function PrintPaymentModal({
    open,
    transaction,
    isConfirming,
    onClose,
    onConfirm,
}) {
    if (!open || !transaction) return null;

    return (
        <div className="print:hidden">
            <Modal
                open={open}
                onClose={() => {
                    if (isConfirming) return;
                    onClose();
                }}
                className="print:hidden"
                title={
                    <span className="flex items-center gap-2">
                        <IconBuildingBank size={20} />
                        Konfirmasi Pembayaran
                    </span>
                }
                description="Transfer Bank"
                size="md"
                footer={
                    <div className="flex w-full gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            disabled={isConfirming}
                            className="flex-1 px-4 py-3 !h-auto rounded-xl text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            loading={isConfirming}
                            onClick={onConfirm}
                            className="flex-1 px-4 py-3 !h-auto rounded-xl !bg-success-500 hover:!bg-success-600 text-white font-medium transition-colors disabled:opacity-50"
                        >
                            {isConfirming ? (
                                "Memproses..."
                            ) : (
                                <>
                                    <IconCheck size={18} />
                                    Konfirmasi Lunas
                                </>
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                Invoice
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {transaction.invoice}
                            </span>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                Pelanggan
                            </span>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                {transaction.customer?.name ?? "Umum"}
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                Total
                            </span>
                            <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                                {formatCurrency(
                                    transaction.grand_total ?? 0
                                )}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-warning-50 dark:bg-warning-900/20 rounded-xl border border-warning-200 dark:border-warning-800">
                        <IconAlertCircle
                            size={20}
                            className="text-warning-600 dark:text-warning-400 flex-shrink-0 mt-0.5"
                        />
                        <p className="text-sm text-warning-800 dark:text-warning-300">
                            Pastikan dana sudah diterima sebelum
                            mengkonfirmasi pembayaran ini. Tindakan ini
                            tidak dapat dibatalkan.
                        </p>
                    </div>
                </div>
            </Modal>
        </div>
    );
}