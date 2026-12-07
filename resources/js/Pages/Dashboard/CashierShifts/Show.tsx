import { useMemo, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import Badge from "@/Components/UI/Badge";
import StatCard from "@/Components/UI/StatCard";
import { cashierShiftDetailStatus, statusMeta } from "@/Utils/status";
import {
    IconArrowLeft,
    IconCashBanknote,
    IconPrinter,
    IconReceipt,
    IconRotateClockwise2,
    IconWallet,
} from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Show({ cashierShift, canForceClose = false }) {
    const { t } = useTranslation();
    const { auth, errors } = usePage().props;
    const { can } = useAuthorization();
    const [actualCash, setActualCash] = useState(
        cashierShift.actual_cash !== null ? String(cashierShift.actual_cash) : ""
    );
    const [closeNotes, setCloseNotes] = useState(cashierShift.close_notes || "");

    const canCloseShift = useMemo(() => {
        if (cashierShift.status !== "open") return false;

        return (
            can("cashier-shifts-close") &&
            (cashierShift.user?.id === auth?.user?.id ||
                auth?.super ||
                canForceClose)
        );
    }, [
        auth?.super,
        auth?.user?.id,
        can,
        canForceClose,
        cashierShift.status,
        cashierShift.user?.id,
    ]);

    const actualCashNumber = Number(actualCash || 0);
    const difference = actualCash === ""
        ? null
        : actualCashNumber - Number(cashierShift.expected_cash || 0);

    const handleCloseShift = (event) => {
        event.preventDefault();

        router.post(route("cashier-shifts.close", cashierShift.id), {
            actual_cash: actualCashNumber,
            close_notes: closeNotes,
        });
    };

    return (
        <>
            <Head title={t("cashierShifts.shiftNumber", { id: cashierShift.id })} />

            <div className="space-y-6">
                <div>
                    <Link
                        href={route("cashier-shifts.index")}
                        className={`mb-3 ${buttonStyles({ variant: "ghost", size: "sm" })}`}
                    >
                        <IconArrowLeft size={16} />
                        <span>{t("cashierShifts.backToHistory")}</span>
                    </Link>
                    <PageHeader
                        title={t("cashierShifts.shiftCashierTitle", {
                        name: cashierShift.user?.name || "-",
                    })}
                        description={t("cashierShifts.openedAt", {
                            date: formatDateTime(cashierShift.opened_at),
                        })}
                        actions={
                            <>
                                {cashierShift.status !== "open" && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() =>
                                            window.open(
                                                route("cashier-shifts.report", {
                                                    cashierShift: cashierShift.id,
                                                    type: "z",
                                                }),
                                                "_blank"
                                            )
                                        }
                                    >
                                        <IconPrinter size={18} />
                                        <span>{t("cashierShifts.printZReport")}</span>
                                    </Button>
                                )}
                                <Badge
                                    tone={statusMeta(cashierShiftDetailStatus, cashierShift.status, t).tone}
                                    className="px-3 py-1.5 text-sm"
                                >
                                    {statusMeta(cashierShiftDetailStatus, cashierShift.status, t).label}
                                </Badge>
                            </>
                        }
                    />
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <StatCard title={t("cashierShifts.openingCash")} value={formatCurrency(cashierShift.opening_cash)} icon={IconWallet} tone="slate" className="dark:border-slate-800 dark:bg-slate-900" />
                    <StatCard title={t("cashierShifts.expectedCash")} value={formatCurrency(cashierShift.expected_cash)} icon={IconCashBanknote} tone="slate" className="dark:border-slate-800 dark:bg-slate-900" />
                    <StatCard title={t("cashierShifts.cashSales")} value={formatCurrency(cashierShift.cash_sales_total)} icon={IconReceipt} tone="slate" className="dark:border-slate-800 dark:bg-slate-900" />
                    <StatCard title={t("cashierShifts.cashRefund")} value={formatCurrency(cashierShift.cash_refund_total)} icon={IconRotateClockwise2} tone="slate" className="dark:border-slate-800 dark:bg-slate-900" />
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("cashierShifts.shiftSummary")}</h2>
                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.cashier")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.user?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.warehouse")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.warehouse?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.openedBy")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.opened_by?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.closedAt")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{formatDateTime(cashierShift.closed_at)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.closedBy")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.closed_by?.name || "-"}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.totalTransactions")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.transactions_count}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.totalRefund")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{cashierShift.sales_returns_count}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.nonCashSales")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{formatCurrency(cashierShift.non_cash_sales_total)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.nonCashRefund")}</p>
                                <p className="mt-2 text-sm text-slate-900 dark:text-white">{formatCurrency(cashierShift.non_cash_refund_total)}</p>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.shiftNotes")}</p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{cashierShift.notes || t("cashierShifts.noOpeningNotes")}</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.closeNotes")}</p>
                                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{cashierShift.close_notes || t("cashierShifts.noClosingNotes")}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("cashierShifts.cashClosing")}</h2>
                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">{t("cashierShifts.expectedCash")}</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(cashierShift.expected_cash)}</span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">{t("cashierShifts.actualCash")}</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.actual_cash === null ? "-" : formatCurrency(cashierShift.actual_cash)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
                                    <span className="text-sm text-slate-500 dark:text-slate-400">{t("cashierShifts.difference")}</span>
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                        {cashierShift.cash_difference === null ? "-" : formatCurrency(cashierShift.cash_difference)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {canCloseShift && (
                            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    {t("cashierShifts.closeShift")}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {t("cashierShifts.closeDescription")}
                                </p>
                                <form onSubmit={handleCloseShift} className="mt-4 space-y-4">
                                    <Field label={t("cashierShifts.actualPhysicalCash")} error={errors?.actual_cash}>
                                        <Input
                                            type="number"
                                            min="0"
                                            value={actualCash}
                                            onChange={(event) => setActualCash(event.target.value)}
                                        />
                                    </Field>
                                    <Field label={t("cashierShifts.closeNotes")}>
                                        <Textarea
                                            rows={4}
                                            value={closeNotes}
                                            onChange={(event) => setCloseNotes(event.target.value)}
                                            placeholder={t("cashierShifts.optional")}
                                        />
                                    </Field>
                                    {difference !== null && (
                                        <div
                                            className={`rounded-xl px-4 py-3 text-sm ${
                                                difference === 0
                                                    ? "bg-success-50 text-success-700 dark:bg-success-950/30 dark:text-success-300"
                                                    : "bg-warning-50 text-warning-700 dark:bg-warning-950/30 dark:text-warning-300"
                                            }`}
                                        >
                                            Selisih closing: {formatCurrency(difference)}
                                        </div>
                                    )}
                                    <Button type="submit">
                                        <IconCashBanknote size={18} />
                                        <span>{t("cashierShifts.finalizeClosing")}</span>
                                    </Button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
