import { useMemo, useRef, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Modal from "@/Components/UI/Modal";
import Select from "@/Components/UI/Select";
import Badge from "@/Components/UI/Badge";
import { cashierShiftStatus, statusMeta } from "@/Utils/status";
import { useAuthorization } from "@/Utils/authorization";
import { formatCurrency, formatDateTime } from "@/Utils/format";
import {
    IconCashBanknote,
    IconClockHour4,
    IconEye,
    IconPrinter,
    IconUser,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({
    shifts,
    filters,
    cashiers = [],
    activeShift = null,
    warehouses = [],
}) {
    const { t } = useTranslation();
    const { auth, errors } = usePage().props;
    const { can } = useAuthorization();
    const [openingCash, setOpeningCash] = useState("");
    const [notes, setNotes] = useState("");
    const [warehouseId, setWarehouseId] = useState(warehouses.length > 0 ? warehouses[0].id : "");
    const [cashModal, setCashModal] = useState(null); // 'in' | 'out' | null
    const [cashAmount, setCashAmount] = useState("");
    const [cashNote, setCashNote] = useState("");
    const cashAmountRef = useRef(null);
    const canOpenShift = can("cashier-shifts-open");

    const currentFilters = useMemo(
        () => ({
            cashier_id: filters?.cashier_id || "",
            status: filters?.status || "",
            opened_from: filters?.opened_from || "",
            opened_to: filters?.opened_to || "",
        }),
        [filters]
    );

    const handleFilterChange = (key, value) => {
        router.get(
            route("cashier-shifts.index"),
            {
                ...currentFilters,
                [key]: value,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const handleOpenShift = (event) => {
        event.preventDefault();

        const payload: { opening_cash: number; notes: string; warehouse_id?: number } = {
            opening_cash: Number(openingCash || 0),
            notes,
        };
        if (warehouseId) {
            payload.warehouse_id = warehouseId;
        }

        router.post(route("cashier-shifts.store"), payload);
    };

    const handleCashMovement = (event) => {
        event.preventDefault();

        router.post(
            route("cashier-shifts.cash-movements.store", activeShift.id),
            {
                type: cashModal,
                amount: Number(cashAmount || 0),
                note: cashNote,
            },
            {
                onSuccess: () => {
                    setCashModal(null);
                    setCashAmount("");
                    setCashNote("");
                },
            }
        );
    };

    return (
        <>
            <Head title={t("cashierShifts.pageTitle")} />

            <div className="space-y-6">
                <div data-tour="shifts-header">
                    <PageHeader
                        title={t("cashierShifts.pageTitle")}
                        description={t("cashierShifts.subtitle")}
                        actions={
                            activeShift && (
                                <Link
                                    href={route("cashier-shifts.show", activeShift.id)}
                                    className={buttonStyles({ variant: "primary" })}
                                >
                                    <IconEye size={18} />
                                    <span>{t("cashierShifts.viewActiveShift")}</span>
                                </Link>
                            )
                        }
                    />
                </div>

                {!activeShift && canOpenShift && (
                    <div
                        data-tour="shifts-open"
                        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t("cashierShifts.openNewShift")}</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{t("cashierShifts.activeShiftRequired")}</p>
                        </div>

                        <form onSubmit={handleOpenShift} className="grid gap-4 md:grid-cols-4">
                            <Field label={t("cashierShifts.openingCash")} error={errors?.opening_cash}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={openingCash}
                                    onChange={(event) => setOpeningCash(event.target.value)}
                                    placeholder="0"
                                />
                            </Field>
                            <Field label={t("cashierShifts.warehouse")}>
                                <Select
                                    value={warehouseId}
                                    onChange={(event) => setWarehouseId(event.target.value)}
                                >
                                    {warehouses.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label={t("cashierShifts.notes")} className="md:col-span-2">
                                <Input
                                    type="text"
                                    value={notes}
                                    onChange={(event) => setNotes(event.target.value)}
                                    placeholder={t("cashierShifts.optional")}
                                />
                            </Field>
                            <div className="md:col-span-4">
                                <Button type="submit">
                                    <IconCashBanknote size={18} />
                                    <span>{t("cashierShifts.openShift")}</span>
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {activeShift && (
                    <div data-tour="shifts-active" className="grid gap-4 md:grid-cols-4">
                        <div className="rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-900/50 dark:bg-success-950/30">
                            <p className="text-xs font-semibold uppercase tracking-wide text-success-700 dark:text-success-300">{t("cashierShifts.activeShift")}</p>
                            <p className="mt-2 text-lg font-semibold text-success-900 dark:text-success-100">
                                {activeShift.user?.name}
                            </p>
                            <p className="mt-1 text-sm text-success-700 dark:text-success-300">
                                {activeShift.warehouse?.name || formatDateTime(activeShift.opened_at, { dateStyle: "medium", timeStyle: "short" })}
                            </p>
                            {activeShift.warehouse && (
                                <p className="text-xs text-success-600 dark:text-success-400">
                                    {activeShift.warehouse.code}
                                </p>
                            )}
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.openingCash")}</p>
                            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(activeShift.opening_cash)}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.expectedCash")}</p>
                            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(activeShift.expected_cash)}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t("cashierShifts.totalTransactions")}</p>
                            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                {activeShift.transactions_count}
                            </p>
                        </div>
                        <div className="flex items-center justify-end gap-2 md:col-span-4">
                            <Button
                                variant="secondary"
                                onClick={() =>
                                    window.open(
                                        route("cashier-shifts.report", {
                                            cashierShift: activeShift.id,
                                            type: "x",
                                        }),
                                        "_blank"
                                    )
                                }
                            >
                                <IconPrinter size={18} />
                                <span>{t("cashierShifts.printXReport")}</span>
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setCashModal("in")}
                                className="border-success-200 text-success-700 hover:bg-success-50 dark:border-success-900/50 dark:text-success-300 dark:hover:bg-success-950/30"
                            >
                                <IconCashBanknote size={18} />
                                <span>{t("cashierShifts.cashIn")}</span>
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setCashModal("out")}
                                className="border-danger-200 text-danger-700 hover:bg-danger-50 dark:border-danger-900/50 dark:text-danger-300 dark:hover:bg-danger-950/30"
                            >
                                <IconCashBanknote size={18} />
                                <span>{t("cashierShifts.cashOut")}</span>
                            </Button>
                        </div>
                    </div>
                )}

                {cashModal && (
                    <Modal
                        open={Boolean(cashModal)}
                        onClose={() => setCashModal(null)}
                        title={cashModal === "in" ? t("cashierShifts.recordCashIn") : t("cashierShifts.recordCashOut")}
                        size="sm"
                        initialFocus={cashAmountRef}
                    >
                        <form onSubmit={handleCashMovement} className="space-y-3">
                            <Field label={t("cashierShifts.amount")} required>
                                <Input
                                    type="number"
                                    min="1"
                                    value={cashAmount}
                                    onChange={(event) => setCashAmount(event.target.value)}
                                    placeholder="0"
                                    required
                                    ref={cashAmountRef}
                                />
                            </Field>
                            <Field label={t("cashierShifts.descriptionOptional")}>
                                <Input
                                    type="text"
                                    value={cashNote}
                                    onChange={(event) => setCashNote(event.target.value)}
                                    placeholder={
                                        cashModal === "in"
                                            ? t("cashierShifts.cashInPlaceholder")
                                            : t("cashierShifts.cashOutPlaceholder")
                                    }
                                    maxLength={255}
                                />
                            </Field>
                            <div className="mt-6 flex gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    fullWidth
                                    onClick={() => setCashModal(null)}
                                >{t("common.buttons.cancel")}</Button>
                                <Button
                                    type="submit"
                                    fullWidth
                                    className={
                                        cashModal === "in"
                                            ? "bg-success-500 hover:bg-success-600"
                                            : "bg-danger-500 hover:bg-danger-600"
                                    }
                                >{t("common.buttons.save")}</Button>
                            </div>
                        </form>
                    </Modal>
                )}

                <div
                    data-tour="shifts-filters"
                    className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4"
                >
                    {cashiers.length > 1 ? (
                        <Field label={t("cashierShifts.cashier")}>
                            <Select
                                value={currentFilters.cashier_id}
                                onChange={(event) => handleFilterChange("cashier_id", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("cashierShifts.allCashiers")}</option>
                                {cashiers.map((cashier) => (
                                    <option key={cashier.id} value={cashier.id}>
                                        {cashier.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    ) : (
                        <div className="flex h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <IconUser size={18} className="mr-2" />
                            {cashiers[0]?.name || auth?.user?.name}
                        </div>
                    )}
                    <Field label={t("cashierShifts.status")}>
                        <Select
                            value={currentFilters.status}
                            onChange={(event) => handleFilterChange("status", event.target.value)}
                            className="h-11"
                        >
                            <option value="">{t("cashierShifts.statusAll")}</option>
                            <option value="open">{t("cashierShifts.statusOpen")}</option>
                            <option value="closed">{t("cashierShifts.statusClosed")}</option>
                            <option value="force_closed">{t("cashierShifts.statusForceClosed")}</option>
                        </Select>
                    </Field>
                    <Field label={t("cashierShifts.fromDate")}>
                        <DateInput
                            value={currentFilters.opened_from}
                            onChange={(event) => handleFilterChange("opened_from", event.target.value)}
                        />
                    </Field>
                    <Field label={t("cashierShifts.toDate")}>
                        <DateInput
                            value={currentFilters.opened_to}
                            onChange={(event) => handleFilterChange("opened_to", event.target.value)}
                        />
                    </Field>
                </div>

                <div data-tour="shifts-history">
                    <Table.Card title={t("cashierShifts.historyTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("cashierShifts.cashier")}</Table.Th>
                                <Table.Th>{t("cashierShifts.status")}</Table.Th>
                                <Table.Th>{t("cashierShifts.open")}</Table.Th>
                                <Table.Th>{t("cashierShifts.close")}</Table.Th>
                                <Table.Th>{t("cashierShifts.expectedCash")}</Table.Th>
                                <Table.Th>{t("cashierShifts.difference")}</Table.Th>
                                <Table.Th className="w-24 text-center">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {shifts.data.length > 0 ? (
                                shifts.data.map((shift) => (
                                    <Table.Tr key={shift.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-slate-800 dark:text-slate-200">
                                                    {shift.user?.name || "-"}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Modal {formatCurrency(shift.opening_cash)}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge tone={statusMeta(cashierShiftStatus, shift.status, t).tone}>
                                                {statusMeta(cashierShiftStatus, shift.status, t).label}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>{formatDateTime(shift.opened_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                        <Table.Td>{formatDateTime(shift.closed_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                        <Table.Td>{formatCurrency(shift.expected_cash)}</Table.Td>
                                        <Table.Td>
                                            {shift.cash_difference === null
                                                ? "-"
                                                : formatCurrency(shift.cash_difference)}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route("cashier-shifts.show", shift.id)}
                                                aria-label={t("cashierShifts.viewShift")}
                                                className={buttonStyles({
                                                    variant: "secondary",
                                                    size: "sm",
                                                    iconOnly: true,
                                                })}
                                            >
                                                <IconEye size={18} />
                                            </Link>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty
                                    colSpan={7}
                                    message={
                                        <div className="text-slate-500 dark:text-slate-400">{t("cashierShifts.empty")}</div>
                                    }
                                >
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconClockHour4 size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
                </div>

                {shifts.last_page > 1 && <Pagination links={shifts.links} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
