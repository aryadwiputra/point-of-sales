import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";

export default function PosCashPayment({
    isCashPayment,
    payable,
    cash,
    cashInput,
    setCashInput,
    quickCashAmounts,
}) {
    const { t } = useTranslation();
    if (!isCashPayment) return null;

    return (
        <div className="space-y-3 rounded-xl border border-primary-100 bg-primary-50/50 p-3 dark:border-primary-900/50 dark:bg-primary-950/20">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        Pembayaran Tunai
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Total tagihan {formatCurrency(payable)}
                    </p>
                </div>
                {cash < payable && payable > 0 && (
                    <span className="text-right text-xs font-semibold text-warning-600 dark:text-warning-400">
                        Kurang {formatCurrency(payable - cash)}
                    </span>
                )}
            </div>

            <div>
                <div className="relative">
                    <span className="absolute left-3 top-[3.125rem] -translate-y-1/2 text-sm text-slate-400">
                        Rp
                    </span>
                    <Field label={t("transactions.numpad")}>
                        <Input
                            type="text"
                            inputMode="numeric"
                            value={cashInput}
                            onChange={(e) =>
                                setCashInput(e.target.value.replace(/[^\d]/g, ""))
                            }
                            placeholder="0"
                            className="h-12 w-full rounded-xl border border-primary-200 bg-white pl-10 pr-4 text-lg font-semibold text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-primary-800 dark:bg-slate-900 dark:text-slate-200"
                        />
                    </Field>
                </div>
            </div>

            <div>
                <div className="mb-2 flex items-center justify-between">
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Nominal Cepat
                    </Label>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCashInput(String(payable))}
                        className="!h-auto !px-0 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                    >
                        Uang pas
                    </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {quickCashAmounts.map((amount) => (
                        <Button
                            key={amount}
                            type="button"
                            variant="ghost"
                            onClick={() => setCashInput(String(amount))}
                            className={`min-h-10 !h-auto !rounded-lg px-1 py-2 text-xs font-semibold transition-all ${
                                Number(cashInput) === amount
                                    ? "!bg-primary-500 !text-white"
                                    : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                            }`}
                        >
                            {formatCurrency(amount)}
                        </Button>
                    ))}
                </div>
            </div>

            <div className={`flex items-center justify-between rounded-lg p-3 ${
                cash >= payable && payable > 0
                    ? "bg-success-100/70 dark:bg-success-950/30"
                    : "bg-white/70 dark:bg-slate-900/50"
            }`}>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                    Kembalian
                </span>
                <span className={`text-lg font-bold ${
                    cash >= payable && payable > 0
                        ? "text-success-600 dark:text-success-400"
                        : "text-slate-400"
                }`}>
                    {formatCurrency(Math.max(cash - payable, 0))}
                </span>
            </div>
        </div>
    );
}