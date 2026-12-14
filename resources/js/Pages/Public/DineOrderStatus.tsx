import { useEffect, useState } from "react";
import { Head } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import { IconCheck, IconClock, IconX, IconRefresh } from "@tabler/icons-react";
import { formatCurrency } from "@/Utils/format";
import { publicDineOrderStatus, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

const STATUS_ICONS = {
    submitted: IconClock,
    accepted: IconCheck,
    completed: IconCheck,
    rejected: IconX,
    cancelled: IconX,
};

const TONE_STYLES = {
    primary: "bg-primary-100 text-primary-700",
    warning: "bg-warning-100 text-warning-700",
    success: "bg-success-100 text-success-700",
    danger: "bg-danger-100 text-danger-700",
    slate: "bg-slate-100 text-slate-500",
};

export default function DineOrderStatus({ order, table, storeName }) {
    const { t } = useTranslation();
    const [currentOrder, setCurrentOrder] = useState(order);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (currentOrder.status === "submitted") {
            const interval = setInterval(async () => {
                setRefreshing(true);
                try {
                    const res = await fetch(route("dine-order.status-check", currentOrder.access_token), {
                        headers: { Accept: "application/json" },
                    });
                    const data = await res.json();
                    if (data.order) {
                        // status-check returns minimal scalar fields — merge so items/product rows from the initial render are kept
                        setCurrentOrder((prev) => ({ ...prev, ...data.order }));
                        if (data.order.status !== "submitted") {
                            clearInterval(interval);
                        }
                    }
                    setRefreshing(false);
                } catch (_) {
                    setRefreshing(false);
                }
            }, 5000);
            return () => clearInterval(interval);
        }
    }, [currentOrder.status, currentOrder.access_token]);

    const status = statusMeta(publicDineOrderStatus, currentOrder.status, t);
    const StatusIcon = STATUS_ICONS[currentOrder.status] ?? IconClock;
    const statusDescription = currentOrder.status ? t(`publicOrder.status.${currentOrder.status}`) : "";
    const statusColor = TONE_STYLES[status.tone] ?? TONE_STYLES.slate;

    return (
        <>
            <Head title={t("publicOrder.pageTitle", { storeName })} />
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-8">
                <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-primary-700 px-6 py-5 text-white text-center">
                        <p className="text-sm opacity-80">{t("publicOrder.statusTitle")}</p>
                        <p className="text-lg font-bold mt-1">{t("publicOrder.table", { name: table.name })}</p>
                        <p className="text-xs opacity-80 mt-1">{storeName}</p>
                    </div>

                    <div className="p-6">
                        <div className={`flex items-center gap-3 p-4 rounded-xl ${statusColor} mb-6`}>
                            <StatusIcon size={24} />
                            <div>
                                <p className="font-semibold">{status.label}</p>
                                <p className="text-sm opacity-80">{statusDescription}</p>
                            </div>
                        </div>

                        <div className="space-y-2 mb-4">
                            {(currentOrder.items ?? []).map((item) => (
                                <div key={item.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                                    <div className="flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-600">
                                            {item.qty}
                                        </span>
                                        <span className="text-sm text-slate-700">{item.product?.title ?? t("publicOrder.productFallback")}</span>
                                    </div>
                                    <span className="text-sm text-slate-600">
                                        {formatCurrency(item.price)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                            <span className="font-semibold text-slate-700">{t("common.labels.total")}</span>
                            <span className="font-bold text-lg text-primary-600">{formatCurrency(currentOrder.subtotal)}</span>
                        </div>

                        {currentOrder.payment_url && (
                            <a
                                href={currentOrder.payment_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 flex items-center justify-center gap-2 w-full rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                            >
                                {t("publicOrder.payNow")}
                            </a>
                        )}

                        {currentOrder.notes && (
                            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                                <p className="text-xs text-slate-500 mb-1">{t("publicOrder.noteLabel")}</p>
                                <p className="text-sm text-slate-700">{currentOrder.notes}</p>
                            </div>
                        )}

                        <div className="mt-4 flex flex-col gap-2">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                                <span>{t("publicOrder.orderNumber", { id: currentOrder.id })}</span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => window.location.reload()}
                                    className="h-auto px-1 py-0 text-xs text-slate-400 hover:text-slate-600"
                                >
                                    <IconRefresh size={12} className={refreshing ? "animate-spin" : ""} />
                                    {t("common.buttons.refresh")}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
