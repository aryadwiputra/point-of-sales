import Select from "@/Components/UI/Select";
import Input from "@/Components/UI/Input";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";

export default function PosSplitTender({
    splitTenders,
    splitRemaining,
    paymentOptions,
    bankAccounts,
    onUpdateTender,
}) {
    const { t } = useTranslation();
    return (
        <div className="space-y-3 rounded-xl border border-primary-100 bg-primary-50/50 p-3 dark:border-primary-900/50 dark:bg-primary-950/20">
            <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    Split Pembayaran
                </p>
                <span
                    className={`text-xs font-semibold ${
                        splitRemaining === 0
                            ? "text-success-600 dark:text-success-400"
                            : "text-warning-600 dark:text-warning-400"
                    }`}
                >
                    {splitRemaining === 0
                        ? t("transactions.complete")
                        : t("transactions.remaining", { amount: formatCurrency(splitRemaining) })}
                </span>
            </div>
            {splitTenders.map((tender, index) => (
                <div
                    key={index}
                    className="space-y-2 rounded-xl bg-white p-3 dark:bg-slate-900"
                >
                    <Select
                        aria-label={t("transactions.paymentMethod")}
                        value={tender.method}
                        onChange={(e) =>
                            onUpdateTender(index, {
                                method: e.target.value,
                                bank_account_id: null,
                            })
                        }
                        size="sm"
                        className="h-9 w-full"
                    >
                        <option value="">
                            Pilih metode...
                        </option>
                        {paymentOptions.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </Select>
                    {tender.method && (
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                                Rp
                            </span>
                            <Input
                                type="text"
                                inputMode="numeric"
                                aria-label={t("transactions.paymentAmount")}
                                value={tender.amount}
                                onChange={(e) =>
                                    onUpdateTender(
                                        index,
                                        {
                                            amount:
                                                e.target.value.replace(
                                                    /[^\d]/g,
                                                    ""
                                                ) || "",
                                        }
                                    )
                                }
                                placeholder={t("transactions.nominal")}
                                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            />
                        </div>
                    )}
                    {tender.method === "cash" && (
                        <Input
                            type="text"
                            inputMode="numeric"
                            aria-label={t("transactions.received")}
                            value={tender.cash_received}
                            onChange={(e) =>
                                onUpdateTender(index, {
                                    cash_received:
                                        e.target.value.replace(
                                            /[^\d]/g,
                                            ""
                                        ) || "",
                                })
                            }
                            placeholder={t("transactions.receivedOptional")}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        />
                    )}
                    {tender.method === "bank_transfer" &&
                        bankAccounts.length > 0 && (
                            <Select
                                aria-label={t("transactions.targetAccount")}
                                value={
                                    tender.bank_account_id ?? ""
                                }
                                onChange={(e) =>
                                    onUpdateTender(index, {
                                        bank_account_id:
                                            Number(
                                                e.target.value
                                            ) || null,
                                    })
                                }
                                size="sm"
                                className="h-9 w-full"
                            >
                                <option value="">
                                    Pilih rekening...
                                </option>
                                {bankAccounts.map(
                                    (bank) => (
                                        <option
                                            key={bank.id}
                                            value={bank.id}
                                        >
                                            {
                                                bank.bank_name
                                            }{" "}
                                            -{" "}
                                            {
                                                bank.account_number
                                            }
                                        </option>
                                    )
                                )}
                            </Select>
                        )}
                </div>
            ))}
        </div>
    );
}