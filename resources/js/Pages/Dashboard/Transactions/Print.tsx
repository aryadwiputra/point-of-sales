import { useEffect, useMemo, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import { normalizeAppearance } from "@/Themes/appearance";
import ThermalReceipt, {
    ThermalReceipt58mm,
} from "@/Components/Receipt/ThermalReceipt";
import ShippingLabel from "@/Components/Receipt/ShippingLabel";
import PrintToolbar from "@/Components/Receipt/PrintToolbar";
import PrintInvoiceView from "@/Components/Receipt/PrintInvoiceView";
import PrintPaymentModal from "@/Components/Receipt/PrintPaymentModal";
import { useAuthorization } from "@/Utils/authorization";
import {
    hasCachedPrinter,
    kickDrawer,
    printReceipt,
    setPrinterMode,
} from "@/Utils/escpos";
import toast from "react-hot-toast";
import {
    formatCurrency,
    formatDate,
    formatTime,
} from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Print({ transaction }) {
    const { t } = useTranslation();
    const { storeProfile, printerSettings, appearance: accountAppearance } = usePage().props;
    const appearance = normalizeAppearance(accountAppearance);
    const { can } = useAuthorization();
    const [printMode, setPrintMode] = useState("invoice");
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
    const [liveStatus, setLiveStatus] = useState(
        transaction?.payment_status || "pending"
    );
    const canConfirmPayment = can("transactions-confirm-payment");

    const printerMode = printerSettings?.mode === "network" ? "network" : "usb";
    const isNetworkPrinter = printerMode === "network";

    useEffect(() => {
        setPrinterMode(printerMode);
    }, [printerMode]);

    const showQris =
        Boolean(transaction?.qr_string) && liveStatus === "pending";

    useEffect(() => {
        if (!showQris) return undefined;
        const timer = setInterval(async () => {
            try {
                const res = await fetch(
                    route("transactions.status", transaction.invoice),
                    { headers: { Accept: "application/json" } }
                );
                const data = await res.json();
                if (data.payment_status && data.payment_status !== liveStatus) {
                    setLiveStatus(data.payment_status);
                    if (data.payment_status === "paid") {
                        toast.success(t("transactions.qrisPaid"));
                        router.reload({ only: ["transaction"] });
                    }
                }
            } catch {
                // ignore transient network errors
            }
        }, 4000);
        return () => clearInterval(timer);
    }, [showQris, transaction?.invoice, liveStatus, t]);

    const items = useMemo(
        () => transaction?.details ?? [],
        [transaction?.details]
    );
    const promoDiscountTotal = useMemo(
        () =>
            items.reduce(
                (sum, item) => sum + Number(item.discount_total || 0),
                0
            ),
        [items]
    );
    const loyaltyDiscountTotal = Number(
        transaction?.loyalty_discount_total || 0
    );
    const voucherDiscountTotal = Number(
        transaction?.customer_voucher_discount || 0
    );
    const baseSubtotal =
        (transaction?.grand_total || 0) +
        (transaction?.discount || 0) -
        (transaction?.shipping_cost || 0) -
        (transaction?.tax_total || 0) +
        promoDiscountTotal +
        loyaltyDiscountTotal +
        voucherDiscountTotal;

    const store = useMemo(
        () => ({
            name: storeProfile?.name || "Dikasir",
            logo: storeProfile?.logo || null,
            address: storeProfile?.address || "",
            phone: storeProfile?.phone || "",
            email: storeProfile?.email || "",
            website: storeProfile?.website || "",
        }),
        [storeProfile]
    );

    const cashLabel = t("transactions.paymentMethods.cash");
    const paymentLabels = {
        cash: cashLabel,
        bank_transfer: t("transactions.paymentLabels.bankTransfer"),
        midtrans: "Midtrans",
        xendit: "Xendit",
        qris: "QRIS",
        split: t("transactions.paymentLabels.split"),
        pay_later: t("transactions.paymentLabels.payLater"),
    };
    const paymentMethodKey = (
        transaction?.payment_method || "cash"
    ).toLowerCase();
    const paymentMethodLabel = paymentLabels[paymentMethodKey] ?? cashLabel;
    const tenderLabels = {
        cash: cashLabel,
        bank_transfer: t("transactions.paymentLabels.bankTransfer"),
        midtrans: "Midtrans",
        xendit: "Xendit",
        qris: "QRIS",
    };

    const paidLabel = t("common.labels.paid");
    const pendingLabel = t("transactions.paymentStatus.pending");
    const paymentStatuses = {
        paid: paidLabel,
        pending:
            transaction?.payment_method === "pay_later"
                ? t("common.labels.unpaid")
                : pendingLabel,
        failed: t("common.labels.failed"),
        expired: t("common.labels.expired"),
        unpaid: t("common.labels.unpaid"),
        partial: t("common.labels.partial"),
    };
    const paymentStatusKey = (transaction?.payment_status || "").toLowerCase();
    const paymentStatusLabel =
        paymentStatuses[paymentStatusKey] ??
        (paymentMethodKey === "cash" ? paidLabel : pendingLabel);

    const statusColors = {
        paid: "bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400",
        pending:
            "bg-warning-100 text-warning-700 dark:bg-warning-900/50 dark:text-warning-400",
        unpaid:
            "bg-warning-100 text-warning-700 dark:bg-warning-900/40 dark:text-warning-400",
        partial:
            "bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-400",
        failed: "bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-400",
        expired:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400",
    };
    const paymentStatusColor =
        statusColors[paymentStatusKey] ?? statusColors.paid;

    const isNonCash = paymentMethodKey !== "cash";
    const showPaymentLink = isNonCash && transaction.payment_url;

    const receiptData = useMemo(() => {
        const orderTypeLabels = {
            in_store: "Di Tempat",
            takeaway: "Bawa Pulang",
            delivery: "Diantar",
        };
        const discountTotal =
            Number(transaction.discount || 0) +
            promoDiscountTotal +
            loyaltyDiscountTotal +
            voucherDiscountTotal;

        return {
            store_name: store.name,
            store_address: store.address,
            store_phone: store.phone,
            invoice: transaction.invoice,
            created_at: `${formatDate(transaction.created_at)}, ${formatTime(transaction.created_at)}`,
            cashier: transaction.cashier?.name,
            customer_name: transaction.customer?.name,
            order_type_label:
                orderTypeLabels[transaction.order_type] ?? transaction.order_type,
            items: items.map((item) => ({
                qty: Number(item.qty),
                name: item.product?.title ?? item.product?.name ?? "Item",
                price: Number(item.price),
            })),
            money: formatCurrency,
            subtotal: baseSubtotal,
            discount_total: discountTotal,
            tax_total: Number(transaction.tax_total || 0),
            shipping_cost: Number(transaction.shipping_cost || 0),
            grand_total: Number(transaction.grand_total || 0),
            payment_method_label: paymentMethodLabel,
            cash_received: isNonCash ? null : Number(transaction.cash || 0),
            change: Number(transaction.change || 0),
            note: transaction.note,
            footer: "Terima kasih!",
        };
    }, [
        store,
        transaction,
        items,
        baseSubtotal,
        promoDiscountTotal,
        loyaltyDiscountTotal,
        voucherDiscountTotal,
        paymentMethodLabel,
        isNonCash,
    ]);

    const openThermalFallback = async (popup) => {
        const target = popup || window.open("", "_blank", "width=400,height=600");
        if (!target) {
            throw new Error("Popup print diblokir. Izinkan popup untuk mencetak struk.");
        }

        try {
            const response = await fetch(
                route("pdf.transactions.thermal", transaction.invoice)
            );
            if (!response.ok) throw new Error(t("transactions.thermalPreviewUnavailable"));
            target.document.open();
            target.document.write(await response.text());
            target.document.close();
            target.focus();
            window.setTimeout(() => target.print(), 150);
        } catch (error) {
            target.close();
            throw error;
        }
    };

    const networkOptions = {
        networkRoute: "transactions.print.network",
        invoice: transaction?.invoice,
    };

    const handleThermalPrint = async () => {
        const paperSize = printMode === "thermal58" ? "58mm" : "80mm";

        // Network mode prints server-side; the browser dialog fallback is usb-only.
        if (isNetworkPrinter) {
            try {
                await printReceipt(receiptData, paperSize, networkOptions);
                toast.success(t("transactions.printedToThermal"));
                if (!isNonCash) {
                    await kickDrawer(networkOptions).catch((error) => {
                        const message = error instanceof Error ? error.message : "";
                        toast.error(t("transactions.drawerOpenFailed", { message }));
                    });
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "";
                toast.error(message || t("transactions.printPreviewFailed"));
            }

            return;
        }

        const fallbackWindow = window.open("", "_blank", "width=400,height=600");

        try {
            await printReceipt(receiptData, paperSize);
            fallbackWindow?.close();
            toast.success(t("transactions.printedToThermal"));
            if (!isNonCash) {
                await kickDrawer().catch((error) => {
                    const message = error instanceof Error ? error.message : "";
                    toast.error(t("transactions.drawerOpenFailed", { message }));
                });
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "";
            toast.error(t("transactions.openingPrintDialog", { message }));
            try {
                await openThermalFallback(fallbackWindow);
            } catch (fallbackError) {
                const message = fallbackError instanceof Error ? fallbackError.message : "";
                toast.error(message || t("transactions.printPreviewFailed"));
            }
        }
    };

    useEffect(() => {
        if (!printerSettings?.autoPrint) return;
        if (!isNetworkPrinter && !hasCachedPrinter()) return;
        if (!transaction?.details?.length) return;
        if (showQris) return;
        (async () => {
            try {
                if (isNetworkPrinter) {
                    await printReceipt(receiptData, printerSettings.paperSize, networkOptions);
                } else {
                    await printReceipt(receiptData, printerSettings.paperSize);
                }
                toast.success(t("transactions.printedAuto"));
                if (!isNonCash) {
                    await (isNetworkPrinter
                        ? kickDrawer(networkOptions)
                        : kickDrawer()).catch((error) => {
                        toast.error(t("transactions.drawerOpenFailed", { message: error.message }));
                    });
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "";
                toast.error(t("transactions.autoPrintFailed", { message }));
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [transaction?.id, printerSettings?.autoPrint, receiptData, isNetworkPrinter]);

    const handleConfirmPayment = () => {
        setIsConfirming(true);
        router.patch(
            route(
                "transactions.confirm-payment",
                transaction.id
            ),
            {},
            {
                onSuccess: () => {
                    setShowConfirmModal(false);
                    setIsConfirming(false);
                },
                onError: () => {
                    setIsConfirming(false);
                },
            }
        );
    };

    return (
        <>
            <Head title={t("transactions.invoiceTitle")} />

            <div
                className={
                    appearance.theme === 'modern'
                        ? 'modern-theme modern-legacy min-h-screen bg-[var(--m-page)] py-8 px-4 print:bg-white print:p-0'
                        : 'min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4 print:bg-white print:p-0'
                }
                data-m-mode={appearance.theme === 'modern' ? appearance.mode : undefined}
                data-color={appearance.theme === 'modern' ? appearance.color : undefined}
                data-font={appearance.theme === 'modern' ? appearance.font : undefined}
            >
                <div className="max-w-4xl mx-auto space-y-6">
                    <PrintToolbar
                        transaction={transaction}
                        printMode={printMode}
                        setPrintMode={setPrintMode}
                        onThermalPrint={handleThermalPrint}
                        showPaymentLink={showPaymentLink}
                        showQris={showQris}
                        canConfirmPayment={canConfirmPayment}
                        paymentMethodKey={paymentMethodKey}
                        paymentStatusKey={paymentStatusKey}
                        onOpenConfirm={() => setShowConfirmModal(true)}
                    />

                    {(printMode === "thermal80" || printMode === "thermal58") && (
                        <div className="flex justify-center print:block">
                            <div className="bg-white rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl p-4 print:shadow-none print:border-0 print:p-0 print:rounded-none">
                                {printMode === "thermal80" ? (
                                    <ThermalReceipt
                                        transaction={transaction}
                                        storeName={store.name}
                                        storeAddress={store.address}
                                        storePhone={store.phone}
                                        storeEmail={store.email}
                                        storeWebsite={store.website}
                                    />
                                ) : (
                                    <ThermalReceipt58mm
                                        transaction={transaction}
                                        storeName={store.name}
                                        storePhone={store.phone}
                                        storeEmail={store.email}
                                        storeWebsite={store.website}
                                    />
                                )}
                            </div>
                        </div>
                    )}

                    {printMode === "shipping" && (
                        <div className="flex justify-center items-center py-10 print:py-0 print:block">
                            <div className="w-full max-w-[150mm] mx-auto transition-all duration-300 transform scale-100 md:scale-110 lg:scale-125 print:scale-100">
                                <ShippingLabel
                                    transaction={transaction}
                                    store={store}
                                />
                            </div>
                        </div>
                    )}

                    {printMode === "invoice" && (
                        <PrintInvoiceView
                            transaction={transaction}
                            store={store}
                            items={items}
                            baseSubtotal={baseSubtotal}
                            promoDiscountTotal={promoDiscountTotal}
                            paymentStatusColor={paymentStatusColor}
                            paymentStatusLabel={paymentStatusLabel}
                            paymentMethodLabel={paymentMethodLabel}
                            paymentMethodKey={paymentMethodKey}
                            tenderLabels={tenderLabels}
                        />
                    )}
                </div>
            </div>

            {showConfirmModal && canConfirmPayment && (
                <PrintPaymentModal
                    open={showConfirmModal}
                    transaction={transaction}
                    isConfirming={isConfirming}
                    onClose={() => setShowConfirmModal(false)}
                    onConfirm={handleConfirmPayment}
                />
            )}
        </>
    );
}