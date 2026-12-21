import Switch from "@/Components/UI/Switch";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import Button from "@/Components/UI/Button";
import Label from "@/Components/UI/Label";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";

export default function PosOrderDetails({
    payLater,
    setPayLater,
    setSelectedBankAccount,
    setPaymentMethod,
    dueDate,
    setDueDate,
    orderType,
    onOrderTypeChange,
    isDelivery,
    courier,
    setCourier,
    shippingInput,
    setShippingInput,
    discountInput,
    setDiscountInput,
    orderNote,
    setOrderNote,
}) {
    const { t } = useTranslation();
    return (
        <>
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        {t("transactions.payLaterNota")}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t("transactions.payLaterDesc")}
                    </p>
                </div>
                <Switch
                    checked={payLater}
                    onChange={(e) => {
                        setPayLater(e.target.checked);
                        if (e.target.checked) {
                            setSelectedBankAccount(null);
                            setPaymentMethod("cash");
                        }
                    }}
                />
            </div>

            {payLater && (
                <Field label={t("transactions.dueDateLabel")}>
                    <DateInput
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                    />
                </Field>
            )}

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {t("transactions.orderDetails")}
                </p>

                <div>
                    <Label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">{t("transactions.orderType")}</Label>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { value: "in_store", label: t("transactions.orderDineIn") },
                            { value: "takeaway", label: t("transactions.orderTakeaway") },
                            { value: "delivery", label: t("transactions.orderDelivery") },
                        ].map((type) => (
                            <Button
                                key={type.value}
                                type="button"
                                variant="ghost"
                                onClick={() => onOrderTypeChange(type.value)}
                                className={`min-h-10 !h-auto !rounded-lg px-1 py-2 text-xs font-semibold transition-all ${
                                    orderType === type.value
                                        ? "!bg-primary-500 !text-white"
                                        : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                                }`}
                            >
                                {type.label}
                            </Button>
                        ))}
                    </div>
                </div>

                {isDelivery && (
                    <div>
                        <Field label={t("transactions.courierLabel")}>
                            <Input
                                value={courier}
                                onChange={(e) => setCourier(e.target.value)}
                                placeholder={t("transactions.courierPlaceholder")}
                            />
                        </Field>
                        <div className="relative mt-2">
                            <span className="absolute left-3 top-[2.875rem] -translate-y-1/2 text-sm text-slate-400">{t("common.labels.currencySymbol")}</span>
                            <Field label={t("transactions.shippingCost")}>
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    value={shippingInput}
                                    onChange={(e) =>
                                        setShippingInput(e.target.value.replace(/[^\d]/g, ""))
                                    }
                                    placeholder="0"
                                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                />
                            </Field>
                        </div>
                        <div className="mt-2 grid grid-cols-4 gap-2">
                            {[10000, 15000, 20000, 25000].map((amt) => (
                                <Button
                                    key={amt}
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setShippingInput(String(amt))}
                                    className={`min-h-9 !h-auto !rounded-lg px-1 py-1.5 text-[11px] font-medium transition-all ${
                                        Number(shippingInput) === amt
                                            ? "!bg-primary-500 !text-white"
                                            : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                                    }`}
                                >
                                    {formatCurrency(amt)}
                                </Button>
                            ))}
                        </div>
                    </div>
                )}

                <div>
                    <div className="relative">
                        <span className="absolute left-3 top-[2.875rem] -translate-y-1/2 text-sm text-slate-400">{t("common.labels.currencySymbol")}</span>
                        <Field label={t("transactions.manualDiscount")}>
                            <Input
                                type="text"
                                inputMode="numeric"
                                value={discountInput}
                                onChange={(e) =>
                                    setDiscountInput(e.target.value.replace(/[^\d]/g, ""))
                                }
                                placeholder="0"
                                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            />
                        </Field>
                    </div>
                </div>

                <Field label={t("common.labels.note")}>
                    <Textarea
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                        rows={2}
                        maxLength={1000}
                        placeholder={t("transactions.orderNote")}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    />
                </Field>
            </div>
        </>
    );
}