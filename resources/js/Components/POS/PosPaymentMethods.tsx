import Button from "@/Components/UI/Button";
import Label from "@/Components/UI/Label";
import { useTranslation } from "react-i18next";
import {
    IconCash,
    IconCreditCard,
    IconBuildingBank,
} from "@tabler/icons-react";

export default function PosPaymentMethods({
    paymentOptions,
    paymentMethod,
    setPaymentMethod,
    payLater,
    splitMode,
    onToggleSplit,
}) {
    const { t } = useTranslation();
    return (
        <div>
            <Label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                Metode Pembayaran
            </Label>
            <div className="grid grid-cols-2 gap-2">
                {paymentOptions.map((method) => (
                    <Button
                        key={method.value}
                        type="button"
                        variant="ghost"
                        onClick={() =>
                            !payLater &&
                            setPaymentMethod(method.value)
                        }
                        disabled={payLater}
                        className={`p-3 !h-auto !rounded-lg !justify-start border-2 transition-all flex items-center gap-2 ${
                            paymentMethod === method.value && !payLater
                                ? "!border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                                : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                        } ${payLater ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                        <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                paymentMethod ===
                                    method.value &&
                                !payLater
                                    ? "bg-primary-500 text-white"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                            }`}
                        >
                            {method.value === "cash" ? (
                                <IconCash size={16} />
                            ) : method.value ===
                              "bank_transfer" ? (
                                <IconBuildingBank
                                    size={16}
                                />
                            ) : (
                                <IconCreditCard size={16} />
                            )}
                        </div>
                        <div className="text-left">
                            <p
                                className={`text-sm font-semibold ${
                                    paymentMethod ===
                                    method.value
                                        ? "text-primary-700 dark:text-primary-300"
                                        : "text-slate-700 dark:text-slate-300"
                                }`}
                            >
                                {method.label}
                            </p>
                        </div>
                    </Button>
                ))}
            </div>
            {!payLater && (
                <Button
                    type="button"
                    variant="ghost"
                    onClick={onToggleSplit}
                    className={`mt-2 w-full !h-auto !rounded-lg border-2 border-dashed p-2 text-xs font-semibold transition-colors ${
                        splitMode
                            ? "!border-primary-400 bg-primary-50 text-primary-700 dark:border-primary-700 dark:bg-primary-950/30 dark:text-primary-300"
                            : "border-slate-300 text-slate-500 hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:text-slate-400"
                    }`}
                >
                    {splitMode
                        ? t("transactions.cancelSplit")
                        : t("transactions.splitPayment")}
                </Button>
            )}
        </div>
    );
}