import { useCallback, useEffect, useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";
import { queueTransaction } from "@/Utils/offlineDb";
import { quickCashAmounts as buildQuickCashAmounts } from "../posMath";

const emptyTender = {
    method: "",
    amount: "",
    cash_received: "",
    bank_account_id: null,
};

export default function usePosCheckout({
    carts,
    selectedCustomer,
    setSelectedCustomer,
    payable,
    discount,
    setDiscountInput,
    redeemPointsInput,
    setRedeemPointsInput,
    shipping,
    setShippingInput,
    selectedVoucherId,
    setSelectedVoucherId,
    defaultPaymentGateway,
    paymentGateways,
    offlineScopeKey,
    refreshPendingCount,
    initialPricingPreview,
    setActivePricingPreview,
    onOfflineCartQueued,
    defaultCourier = "",
    defaultShippingFee = 0,
}) {
    const { t } = useTranslation();
    const [cashInput, setCashInput] = useState("");
    const [orderType, setOrderType] = useState("in_store");
    const [orderNote, setOrderNote] = useState("");
    const [courier, setCourier] = useState(defaultCourier);
    const [paymentMethod, setPaymentMethod] = useState(
        defaultPaymentGateway ?? "cash"
    );
    const [selectedDineTable, setSelectedDineTable] = useState(null);
    const [selectedDineBillId, setSelectedDineBillId] = useState(null);
    const [payLater, setPayLater] = useState(false);
    const [dueDate, setDueDate] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedBankAccount, setSelectedBankAccount] = useState(null);
    const [splitMode, setSplitMode] = useState(false);
    const [splitTenders, setSplitTenders] = useState([{ ...emptyTender }, { ...emptyTender }]);

    useEffect(() => {
        setPaymentMethod(defaultPaymentGateway ?? "cash");
    }, [defaultPaymentGateway]);

    const paymentOptions = useMemo(() => {
        const options = Array.isArray(paymentGateways)
            ? paymentGateways.filter(
                  (gateway) =>
                      gateway?.value && gateway.value.toLowerCase() !== "cash"
              )
            : [];

        return [
            {
                value: "cash",
                label: t("transactions.paymentMethods.cash"),
                description: t("transactions.cashDescription"),
            },
            ...options,
        ];
    }, [paymentGateways, t]);

    const isCashPayment = !payLater && !splitMode && paymentMethod === "cash";
    const isDelivery = orderType === "delivery";
    const cash = useMemo(
        () => (isCashPayment ? Math.max(0, Number(cashInput) || 0) : payable),
        [cashInput, isCashPayment, payable]
    );
    const quickCashAmounts = useMemo(
        () => buildQuickCashAmounts(payable),
        [payable]
    );

    useEffect(() => {
        if (!isCashPayment && payable >= 0) {
            setCashInput(String(payable));
        }
    }, [isCashPayment, payable]);

    const activeSplitTenders = useMemo(
        () => splitTenders.filter((t) => t.method && Number(t.amount) > 0),
        [splitTenders]
    );
    const splitTotal = useMemo(
        () => activeSplitTenders.reduce((sum, t) => sum + Number(t.amount || 0), 0),
        [activeSplitTenders]
    );
    const splitRemaining = payable - splitTotal;
    const updateSplitTender = (index, patch) =>
        setSplitTenders((prev) =>
            prev.map((tender, i) =>
                i === index ? { ...tender, ...patch } : tender
            )
        );
    const resetSplitTenders = useCallback(() => {
        setSplitMode(false);
        setSplitTenders([{ ...emptyTender }, { ...emptyTender }]);
    }, []);

    const toggleSplit = () => {
        if (splitMode) {
            resetSplitTenders();
        } else {
            setSplitMode(true);
            setSplitTenders([
                { ...emptyTender, method: "cash" },
                { ...emptyTender },
            ]);
        }
    };

    const handleOrderTypeChange = (value) => {
        setOrderType(value);

        if (value !== "delivery") {
            setShippingInput("");
            setCourier(defaultCourier);
        } else if (defaultShippingFee > 0) {
            // Prefill the configured default fee when switching to delivery.
            setShippingInput(String(defaultShippingFee));
        }
    };

    const handleSubmitTransaction = useCallback(() => {
        if (carts.length === 0) {
            toast.error(t("transactions.cartEmptyToast"));
            return;
        }

        if (payLater && !selectedCustomer?.id) {
            toast.error(t("transactions.notaBarangCustomer"));
            return;
        }

        if (payLater && !dueDate) {
            toast.error(t("transactions.dueDateRequired"));
            return;
        }

        if (!payLater && isCashPayment && cash < payable) {
            toast.error(t("transactions.paymentLessThanTotal"));
            return;
        }

        const isBankTransfer = paymentMethod === "bank_transfer";
        if (!splitMode && isBankTransfer && !selectedBankAccount) {
            toast.error(t("transactions.selectBankAccount"));
            return;
        }

        if (splitMode) {
            if (payLater) {
                toast.error(t("transactions.splitNotForNota"));
                return;
            }
            if (activeSplitTenders.length < 2) {
                toast.error(t("transactions.splitNeeds2"));
                return;
            }
            if (splitRemaining !== 0) {
                toast.error(
                    splitRemaining > 0
                        ? t("transactions.shortfallToComplete", { amount: formatCurrency(splitRemaining) })
                        : t("transactions.excessFromTotal", { amount: formatCurrency(-splitRemaining) })
                );
                return;
            }
            const bankTender = activeSplitTenders.find(
                (t) => t.method === "bank_transfer"
            );
            if (bankTender && !bankTender.bank_account_id) {
                toast.error(t("transactions.selectBankForTransfer"));
                return;
            }
            const cashTender = activeSplitTenders.find(
                (t) => t.method === "cash"
            );
            if (
                cashTender &&
                Number(cashTender.cash_received || 0) < Number(cashTender.amount)
            ) {
                toast.error(t("transactions.cashSplitLess"));
                return;
            }
        }

        setIsSubmitting(true);

        if (!navigator.onLine) {
            const payload = {
                client_uuid: crypto.randomUUID(),
                customer_id: selectedCustomer?.id ?? null,
                discount,
                redeem_points: Number(redeemPointsInput || 0),
                customer_voucher_id: selectedVoucherId || null,
                shipping_cost: shipping,
                courier: isDelivery ? courier || null : null,
                grand_total: payable,
                cash: isCashPayment ? cash : payable,
                payment_method: payLater
                    ? "pay_later"
                    : splitMode
                      ? "split"
                      : isCashPayment
                        ? "cash"
                        : isBankTransfer
                          ? "bank_transfer"
                          : paymentMethod,
                tenders: splitMode
                    ? activeSplitTenders.map((tender) => ({
                          method: tender.method,
                          amount: Number(tender.amount),
                          cash_received:
                              tender.method === "cash"
                                  ? Number(tender.cash_received || tender.amount)
                                  : null,
                          bank_account_id:
                              tender.method === "bank_transfer"
                                  ? tender.bank_account_id
                                  : null,
                      }))
                    : null,
                payment_gateway: null,
                pay_later: payLater,
                due_date: payLater ? dueDate : null,
                bank_account_id: isBankTransfer ? selectedBankAccount?.id : null,
                order_type: orderType,
                note: orderNote || null,
                items: carts.map((item) => ({
                    product_id: item.product_id,
                    unit_id: item.unit?.id ?? item.unit_id ?? null,
                    qty: Number(item.qty),
                })),
            };
            queueTransaction(payload, offlineScopeKey).then(() => {
                refreshPendingCount();
                // The offline cart was just queued — empty it so the POS
                // returns to a clean slate instead of showing stale lines.
                onOfflineCartQueued?.();
                setActivePricingPreview(initialPricingPreview);
                toast.success(t("transactions.savedOffline"));
            });
            setIsSubmitting(false);
            return;
        }

        router.post(
            route("transactions.store"),
            {
                customer_id: selectedCustomer?.id ?? null,
                discount,
                redeem_points: Number(redeemPointsInput || 0),
                customer_voucher_id: selectedVoucherId || null,
                shipping_cost: shipping,
                courier: isDelivery ? courier || null : null,
                grand_total: payable,
                cash: isCashPayment ? cash : payable,
                change: isCashPayment ? Math.max(cash - payable, 0) : 0,
                tenders: splitMode
                    ? activeSplitTenders.map((tender) => ({
                          method: tender.method,
                          amount: Number(tender.amount),
                          cash_received:
                              tender.method === "cash"
                                  ? Number(tender.cash_received || tender.amount)
                                  : null,
                          bank_account_id:
                              tender.method === "bank_transfer"
                                  ? tender.bank_account_id
                                  : null,
                      }))
                    : null,
                payment_gateway: splitMode
                    ? null
                    : payLater
                      ? null
                      : isCashPayment
                        ? null
                        : paymentMethod,
                bank_account_id: isBankTransfer
                    ? selectedBankAccount?.id
                    : null,
                pay_later: payLater,
                due_date: dueDate,
                order_type: orderType,
                note: orderNote || null,
            },
            {
                onSuccess: () => {
                    setDiscountInput("");
                    setRedeemPointsInput("");
                    setCashInput("");
                    setShippingInput("");
                    setSelectedCustomer(null);
                    setSelectedBankAccount(null);
                    resetSplitTenders();
                    setSelectedVoucherId("");
                    setPaymentMethod(defaultPaymentGateway ?? "cash");
                    setPayLater(false);
                    setDueDate("");
                    setOrderType("in_store");
                    setOrderNote("");
                    setCourier(defaultCourier);
                    setIsSubmitting(false);
                    toast.success(t("transactions.transactionSuccess"));
                },
                onError: () => {
                    setIsSubmitting(false);
                    toast.error(t("transactions.saveFailed"));
                },
            }
        );
    }, [
        carts,
        payLater,
        selectedCustomer?.id,
        dueDate,
        isCashPayment,
        cash,
        payable,
        paymentMethod,
        splitMode,
        selectedBankAccount,
        activeSplitTenders,
        splitRemaining,
        orderType,
        orderNote,
        discount,
        redeemPointsInput,
        selectedVoucherId,
        shipping,
        offlineScopeKey,
        refreshPendingCount,
        defaultPaymentGateway,
        initialPricingPreview,
        resetSplitTenders,
        setActivePricingPreview,
        setDiscountInput,
        setRedeemPointsInput,
        setSelectedCustomer,
        setShippingInput,
        setSelectedVoucherId,
        onOfflineCartQueued,
        courier,
        defaultCourier,
        isDelivery,
        t,
    ]);

    const handleSendToTable = () => {
        if (!selectedDineBillId) {
            toast.error(t("transactions.selectBill"));
            return;
        }
        if (!carts.length) {
            toast.error(t("transactions.cartEmptyShort"));
            return;
        }

        setIsSubmitting(true);

        router.post(
            route("dine-bills.submit-cart", selectedDineBillId),
            {},
            {
                onSuccess: () => {
                    setDiscountInput("");
                    setRedeemPointsInput("");
                    setCashInput("");
                    setShippingInput("");
                    setSelectedCustomer(null);
                    setSelectedBankAccount(null);
                    resetSplitTenders();
                    setSelectedVoucherId("");
                    setPaymentMethod(defaultPaymentGateway ?? "cash");
                    setPayLater(false);
                    setDueDate("");
                    setOrderType("in_store");
                    setOrderNote("");
                    setCourier(defaultCourier);
                    setSelectedDineTable(null);
                    setSelectedDineBillId(null);
                    setIsSubmitting(false);
                    toast.success(t("transactions.sentToTable"));
                },
                onError: () => {
                    setIsSubmitting(false);
                    toast.error(t("transactions.sendToTableFailed"));
                },
            }
        );
    };

    return {
        cashInput,
        setCashInput,
        orderType,
        setOrderType,
        orderNote,
        setOrderNote,
        courier,
        setCourier,
        paymentMethod,
        setPaymentMethod,
        selectedDineTable,
        setSelectedDineTable,
        selectedDineBillId,
        setSelectedDineBillId,
        payLater,
        setPayLater,
        dueDate,
        setDueDate,
        isSubmitting,
        selectedBankAccount,
        setSelectedBankAccount,
        splitMode,
        setSplitMode,
        splitTenders,
        setSplitTenders,
        updateSplitTender,
        resetSplitTenders,
        toggleSplit,
        activeSplitTenders,
        splitRemaining,
        paymentOptions,
        isCashPayment,
        isDelivery,
        cash,
        quickCashAmounts,
        handleOrderTypeChange,
        handleSubmitTransaction,
        handleSendToTable,
    };
}