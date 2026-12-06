import {
    IconBuildingBank,
    IconCheck,
    IconAlertCircle,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import { formatCurrency } from "@/Utils/format";

export default function PaymentConfirmModal({
    open,
    transaction,
    isConfirming,
    onClose,
    onConfirm,
}) {
    const { t } = useTranslation();
    if (!open || !transaction) return null;

    return (
        <Modal
            open={open}
            onClose={() => {
                if (isConfirming) return;
                onClose();
            }}
            title={
                <span className="flex items-center gap-2">
                    <IconBuildingBank size={20} />
                    {t("transactions.confirmPayment")}
                </span>
            }
            description={t("transactions.paymentMethods.bankTransfer")}
            size="md"
            footer={
                <div className="flex w-full gap-3">
                    <Button
                        variant="secondary"
                        className="flex-1"
                        onClick={onClose}
                        disabled={isConfirming}
                    >
                        {t("common.buttons.cancel")}
                    </Button>
                    <Button
                        className="flex-1 bg-success-500 hover:bg-success-600"
                        loading={isConfirming}
                        onClick={onConfirm}
                    >
                        {isConfirming ? (
                            t("transactions.processing")
                        ) : (
                            <>
                                <IconCheck size={18} />
                                {t("transactions.confirmPaid")}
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
                            {t("transactions.customer")}
                        </span>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {transaction.customer?.name ?? t("transactions.umum")}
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
    );
}