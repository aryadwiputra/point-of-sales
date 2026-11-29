import { useMemo, useRef, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import Button, { buttonStyles } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Modal from "@/Components/UI/Modal";
import Select from "@/Components/UI/Select";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconCashBanknote,
    IconClockHour4,
    IconEye,
    IconPrinter,
    IconUser,
} from "@tabler/icons-react";

const formatCurrency = (value = 0) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(value);

const formatDateTime = (value) => {
    if (!value) return "-";

    return new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
};

export default function Index({
    shifts,
    filters,
    cashiers = [],
    activeShift = null,
    warehouses = [],
}) {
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

        const payload = {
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
            <Head title="Shift Kasir" />

            <div className="space-y-6">
                <div
                    data-tour="shifts-header"
                    className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                >
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Shift Kasir</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Buka shift, pantau shift aktif, dan review cash closing.
                        </p>
                    </div>
                    {activeShift && (
                        <Link
                            href={route("cashier-shifts.show", activeShift.id)}
                            className={buttonStyles({ variant: "primary" })}
                        >
                            <IconEye size={18} />
                            <span>Lihat Shift Aktif</span>
                        </Link>
                    )}
                </div>

                {!activeShift && canOpenShift && (
                    <div
                        data-tour="shifts-open"
                        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                Buka Shift Baru
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                Shift aktif diperlukan sebelum kasir dapat memproses transaksi.
                            </p>
                        </div>

                        <form onSubmit={handleOpenShift} className="grid gap-4 md:grid-cols-4">
                            <Field label="Modal Awal" error={errors?.opening_cash}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={openingCash}
                                    onChange={(event) => setOpeningCash(event.target.value)}
                                    placeholder="0"
                                />
                            </Field>
                            <Field label="Gudang / Cabang">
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
                            <Field label="Catatan" className="md:col-span-2">
                                <Input
                                    type="text"
                                    value={notes}
                                    onChange={(event) => setNotes(event.target.value)}
                                    placeholder="Opsional"
                                />
                            </Field>
                            <div className="md:col-span-4">
                                <Button type="submit">
                                    <IconCashBanknote size={18} />
                                    <span>Buka Shift</span>
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {activeShift && (
                    <div data-tour="shifts-active" className="grid gap-4 md:grid-cols-4">
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                                Shift Aktif
                            </p>
                            <p className="mt-2 text-lg font-semibold text-emerald-900 dark:text-emerald-100">
                                {activeShift.user?.name}
                            </p>
                            <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
                                {activeShift.warehouse?.name || formatDateTime(activeShift.opened_at)}
                            </p>
                            {activeShift.warehouse && (
                                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                                    {activeShift.warehouse.code}
                                </p>
                            )}
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Modal Awal
                            </p>
                            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(activeShift.opening_cash)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Expected Cash
                            </p>
                            <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                                {formatCurrency(activeShift.expected_cash)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Total Transaksi
                            </p>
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
                                <span>Cetak Laporan X</span>
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setCashModal("in")}
                                className="border-success-200 text-success-700 hover:bg-success-50 dark:border-success-900/50 dark:text-success-300 dark:hover:bg-success-950/30"
                            >
                                <IconCashBanknote size={18} />
                                <span>Kas Masuk</span>
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setCashModal("out")}
                                className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
                            >
                                <IconCashBanknote size={18} />
                                <span>Kas Keluar</span>
                            </Button>
                        </div>
                    </div>
                )}

                {cashModal && (
                    <Modal
                        open={Boolean(cashModal)}
                        onClose={() => setCashModal(null)}
                        title={cashModal === "in" ? "Catat Kas Masuk" : "Catat Kas Keluar"}
                        size="sm"
                        initialFocus={cashAmountRef}
                    >
                        <form onSubmit={handleCashMovement} className="space-y-3">
                            <Field label="Nominal" required>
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
                            <Field label="Keterangan (opsional)">
                                <Input
                                    type="text"
                                    value={cashNote}
                                    onChange={(event) => setCashNote(event.target.value)}
                                    placeholder={
                                        cashModal === "in"
                                            ? "Misal: setoran tambahan modal"
                                            : "Misal: beli galon, kirim uang ke kasir pusat"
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
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    fullWidth
                                    className={
                                        cashModal === "in"
                                            ? "bg-success-500 hover:bg-success-600"
                                            : "bg-danger-500 hover:bg-danger-600"
                                    }
                                >
                                    Simpan
                                </Button>
                            </div>
                        </form>
                    </Modal>
                )}

                <div
                    data-tour="shifts-filters"
                    className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4"
                >
                    {cashiers.length > 1 ? (
                        <Field label="Kasir">
                            <Select
                                value={currentFilters.cashier_id}
                                onChange={(event) => handleFilterChange("cashier_id", event.target.value)}
                                className="h-11"
                            >
                                <option value="">Semua Kasir</option>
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
                    <Field label="Status">
                        <Select
                            value={currentFilters.status}
                            onChange={(event) => handleFilterChange("status", event.target.value)}
                            className="h-11"
                        >
                            <option value="">Semua Status</option>
                            <option value="open">Open</option>
                            <option value="closed">Closed</option>
                            <option value="force_closed">Force Closed</option>
                        </Select>
                    </Field>
                    <Field label="Dari Tanggal">
                        <DateInput
                            value={currentFilters.opened_from}
                            onChange={(event) => handleFilterChange("opened_from", event.target.value)}
                        />
                    </Field>
                    <Field label="Sampai Tanggal">
                        <DateInput
                            value={currentFilters.opened_to}
                            onChange={(event) => handleFilterChange("opened_to", event.target.value)}
                        />
                    </Field>
                </div>

                <div data-tour="shifts-history">
                    <Table.Card title="Histori Shift Kasir">
                    <Table>
                        <Table.Thead>
                            <tr>
                                <Table.Th>Kasir</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Buka</Table.Th>
                                <Table.Th>Tutup</Table.Th>
                                <Table.Th>Expected Cash</Table.Th>
                                <Table.Th>Selisih</Table.Th>
                                <Table.Th className="w-24 text-center">Aksi</Table.Th>
                            </tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {shifts.data.length > 0 ? (
                                shifts.data.map((shift) => (
                                    <tr key={shift.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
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
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                    shift.status === "open"
                                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                        : shift.status === "force_closed"
                                                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                                                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                }`}
                                            >
                                                {shift.status === "open"
                                                    ? "Open"
                                                    : shift.status === "force_closed"
                                                      ? "Force Closed"
                                                      : "Closed"}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>{formatDateTime(shift.opened_at)}</Table.Td>
                                        <Table.Td>{formatDateTime(shift.closed_at)}</Table.Td>
                                        <Table.Td>{formatCurrency(shift.expected_cash)}</Table.Td>
                                        <Table.Td>
                                            {shift.cash_difference === null
                                                ? "-"
                                                : formatCurrency(shift.cash_difference)}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <Link
                                                href={route("cashier-shifts.show", shift.id)}
                                                aria-label="Lihat shift"
                                                className={buttonStyles({
                                                    variant: "secondary",
                                                    size: "sm",
                                                    iconOnly: true,
                                                })}
                                            >
                                                <IconEye size={18} />
                                            </Link>
                                        </Table.Td>
                                    </tr>
                                ))
                            ) : (
                                <Table.Empty
                                    colSpan={7}
                                    message={
                                        <div className="text-slate-500 dark:text-slate-400">
                                            Belum ada histori shift kasir.
                                        </div>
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
