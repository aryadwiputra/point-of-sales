import { useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/UI/Modal";
import Button from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Label from "@/Components/UI/Label";
import Select from "@/Components/UI/Select";
import NumpadModal from "@/Components/POS/NumpadModal";
import toast from "react-hot-toast";
import { formatCurrency } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function SettleBillModal({
    show,
    bill,
    customers = [],
    paymentGateways = [],
    bankAccounts = [],
    defaultPaymentGateway = "cash",
    onClose,
}) {
    const { t } = useTranslation();
    const [customerId, setCustomerId] = useState("");
    const [voucherId, setVoucherId] = useState("");
    const [discount, setDiscount] = useState("");
    const [redeemPoints, setRedeemPoints] = useState("");
    const [paymentMethod, setPaymentMethod] = useState(defaultPaymentGateway);
    const [cash, setCash] = useState("");
    const [bankAccountId, setBankAccountId] = useState("");
    const [payLater, setPayLater] = useState(false);
    const [dueDate, setDueDate] = useState("");
    const [splitMode, setSplitMode] = useState(false);
    const [tenders, setTenders] = useState([
        { method: "cash", amount: "", cash_received: "", bank_account_id: "" },
        { method: "bank_transfer", amount: "", cash_received: "", bank_account_id: "" },
    ]);
    const [numpadOpen, setNumpadOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const customer = customers.find((candidate) => String(candidate.id) === String(customerId));
    const vouchers = customer?.vouchers ?? [];
    const subtotal = Number(bill?.subtotal ?? 0);
    const manualDiscount = Math.max(0, Number(discount || 0));
    const pointsDiscount = Math.max(0, Number(redeemPoints || 0)) * 100;
    const estimatedTotal = Math.max(0, subtotal - manualDiscount - pointsDiscount);
    const cashValue = Number(cash || 0);
    const change = Math.max(0, cashValue - estimatedTotal);
    const activeTenders = tenders.filter((tender) => tender.method && Number(tender.amount) > 0);

    const paymentOptions = useMemo(() => {
        const gateways = (paymentGateways ?? []).filter(
            (gateway) => gateway?.value && gateway.value.toLowerCase() !== "cash"
        );
        return [
            { value: "cash", label: t("transactions.paymentMethods.cash") },
            ...gateways.map((gateway) => ({ value: gateway.value, label: gateway.label ?? gateway.value })),
        ];
    }, [paymentGateways, t]);

    const updateTender = (index, patch) => {
        setTenders((current) =>
            current.map((tender, position) => (position === index ? { ...tender, ...patch } : tender))
        );
    };

    const submit = () => {
        if (!bill) return;
        if (payLater && (!customerId || !dueDate)) {
            toast.error(t("dineIn.billRequired"));
            return;
        }
        if (!payLater && !splitMode && paymentMethod === "cash" && cashValue < estimatedTotal) {
            toast.error(t("dineIn.cashLessThanTotal"));
            return;
        }

        setSubmitting(true);
        router.post(
            route("dine-bills.settle", bill.id),
            {
                customer_id: customerId || null,
                customer_voucher_id: voucherId || null,
                discount: manualDiscount,
                redeem_points: Number(redeemPoints || 0),
                pay_later: payLater,
                due_date: payLater ? dueDate : null,
                cash: splitMode ? estimatedTotal : cashValue,
                payment_gateway: splitMode || payLater ? null : (paymentMethod === "cash" ? null : paymentMethod),
                bank_account_id: bankAccountId || null,
                tenders: splitMode
                    ? activeTenders.map((tender) => ({
                          method: tender.method,
                          amount: Number(tender.amount),
                          cash_received:
                              tender.method === "cash" ? Number(tender.cash_received || tender.amount) : null,
                          bank_account_id:
                              tender.method === "bank_transfer" ? tender.bank_account_id || null : null,
                      }))
                    : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    onClose();
                },
                onError: () => {
                    setSubmitting(false);
                    toast.error(t("dineIn.payFailed"));
                },
            }
        );
    };

    return (
        <>
            <Modal open={show} onClose={onClose} title={`Bayar Bill ${bill?.sequence ?? ""}`} size="lg">
                <div className="space-y-4">
                    <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                        <div className="flex justify-between">
                            <span>{t("common.labels.subtotal")}</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>{t("common.labels.discount")}</span>
                            <span>- {formatCurrency(manualDiscount + pointsDiscount)}</span>
                        </div>
                        <div className="mt-1 flex justify-between font-bold">
                            <span>{t("dineIn.estimatedTotal")}</span>
                            <span>{formatCurrency(estimatedTotal)}</span>
                        </div>
                    </div>

                    <Field label={t("customers.title")}>
                        <Select
                            value={customerId}
                            onChange={(event) => {
                                setCustomerId(event.target.value);
                                setVoucherId("");
                                setRedeemPoints("");
                            }}
                        >
                            <option value="">{t("common.labels.generalCustomer")}</option>
                            {customers.map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                    {candidate.name}
                                </option>
                            ))}
                        </Select>
                    </Field>

                    {customer?.is_loyalty_member && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field label={`Poin (${customer.loyalty_points ?? 0})`}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={redeemPoints}
                                    onChange={(event) => setRedeemPoints(event.target.value)}
                                />
                            </Field>
                            <Field label={t("transactions.voucher")}>
                                <Select
                                    value={voucherId}
                                    onChange={(event) => setVoucherId(event.target.value)}
                                >
                                    <option value="">{t("transactions.noVoucher")}</option>
                                    {vouchers.map((voucher) => (
                                        <option key={voucher.id} value={voucher.id}>
                                            {voucher.code} - {voucher.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        </div>
                    )}

                    <Field label={t("transactions.manualDiscount")}>
                        <Input
                            type="number"
                            min="0"
                            value={discount}
                            onChange={(event) => setDiscount(event.target.value)}
                        />
                    </Field>

                    <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                            checked={payLater}
                            onChange={(event) => setPayLater(event.target.checked)}
                        />
                        {t("transactions.payLaterNota")}
                    </label>

                    {payLater && (
                        <Field label={t("common.labels.dueDate")}>
                            <DateInput
                                
                                value={dueDate}
                                onChange={(event) => setDueDate(event.target.value)}
                            />
                        </Field>
                    )}

                    {!payLater && (
                        <>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={splitMode}
                                    onChange={(event) => setSplitMode(event.target.checked)}
                                />
                                {t("dineIn.splitMaxHint")}
                            </label>

                            {!splitMode ? (
                                <>
                                    <Field label={t("dineIn.paymentMethodLabel")}>
                                        <Select
                                            value={paymentMethod}
                                            onChange={(event) => setPaymentMethod(event.target.value)}
                                        >
                                            {paymentOptions.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </Select>
                                    </Field>

                                    {paymentMethod === "cash" ? (
                                        <div>
                                            <Label>{t("dineIn.cash")}</Label>
                                            <Button
                                                variant="secondary"
                                                fullWidth
                                                onClick={() => setNumpadOpen(true)}
                                                className="mt-1 !h-auto justify-start px-3 py-3 text-lg font-semibold"
                                            >
                                                {formatCurrency(cashValue)}
                                            </Button>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {t("dineIn.changeLabel")} {formatCurrency(change)}
                                            </p>
                                        </div>
                                    ) : paymentMethod === "bank_transfer" ? (
                                        <Field label={t("dineIn.targetAccount")}>
                                            <Select
                                                value={bankAccountId}
                                                onChange={(event) => setBankAccountId(event.target.value)}
                                            >
                                                <option value="">{t("receivables.selectBankAccount")}</option>
                                                {bankAccounts.map((bank) => (
                                                    <option key={bank.id} value={bank.id}>
                                                        {bank.bank_name} - {bank.account_number}
                                                    </option>
                                                ))}
                                            </Select>
                                        </Field>
                                    ) : null}
                                </>
                            ) : (
                                <div className="space-y-3">
                                    {tenders.map((tender, index) => (
                                        <div
                                            key={index}
                                            className="grid gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:grid-cols-3"
                                        >
                                            <Select
                                                value={tender.method}
                                                onChange={(event) => updateTender(index, { method: event.target.value })}
                                                aria-label={t("dineIn.paymentMethodLabel")}
                                            >
                                                {paymentOptions.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </Select>
                                            <Input
                                                type="number"
                                                placeholder={t("dineIn.amount")}
                                                aria-label={t("dineIn.paymentAmount")}
                                                value={tender.amount}
                                                onChange={(event) => updateTender(index, { amount: event.target.value })}
                                            />
                                            {tender.method === "bank_transfer" ? (
                                                <Select
                                                    value={tender.bank_account_id}
                                                    onChange={(event) =>
                                                        updateTender(index, { bank_account_id: event.target.value })
                                                    }
                                                    aria-label={t("dineIn.paymentAccount")}
                                                >
                                                    <option value="">{t("receivables.bankAccount")}</option>
                                                    {bankAccounts.map((bank) => (
                                                        <option key={bank.id} value={bank.id}>
                                                            {bank.bank_name}
                                                        </option>
                                                    ))}
                                                </Select>
                                            ) : (
                                                <Input
                                                    type="number"
                                                    placeholder={t("dineIn.receivedCash")}
                                                    aria-label={t("dineIn.receivedCash")}
                                                    value={tender.cash_received}
                                                    onChange={(event) =>
                                                        updateTender(index, { cash_received: event.target.value })
                                                    }
                                                />
                                            )}
                                        </div>
                                    ))}
                                    <p className="text-xs text-slate-500">
                                        {t("dineIn.totalTenderAmount", {
                                            amount: formatCurrency(
                                                activeTenders.reduce(
                                                    (sum, tender) => sum + Number(tender.amount || 0),
                                                    0
                                                )
                                            ),
                                        })}
                                    </p>
                                </div>
                            )}
                        </>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={onClose}>{t("common.buttons.cancel")}</Button>
                        <Button onClick={submit} loading={submitting}>{t("receipt.pay")}</Button>
                    </div>
                </div>
            </Modal>

            <NumpadModal
                isOpen={numpadOpen}
                onClose={() => setNumpadOpen(false)}
                onConfirm={(value) => setCash(String(value))}
                title={t("dineIn.cash")}
                initialValue={cashValue}
                isCurrency
            />
        </>
    );
}
