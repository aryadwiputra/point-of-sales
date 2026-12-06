import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import PageHeader from "@/Components/UI/PageHeader";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import { IconWallet } from "@tabler/icons-react";

export default function PosShiftGate({ warehouses, errors, canOpenShift }) {
    const [openingCashInput, setOpeningCashInput] = useState("");
    const [shiftNotesInput, setShiftNotesInput] = useState("");
    const [shiftWarehouseId, setShiftWarehouseId] = useState(
        warehouses.length > 0 ? warehouses[0].id : ""
    );

    const handleOpenShift = () => {
        router.post(route("cashier-shifts.store"), {
            opening_cash: Number(openingCashInput || 0),
            notes: shiftNotesInput,
            warehouse_id: shiftWarehouseId || undefined,
            redirect_to: "transactions",
        });
    };

    return (
        <>
            <Head title="Buka Shift Kasir" />

            <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl items-center justify-center px-4 py-10">
                <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <IconWallet size={28} />
                    </div>
                    <PageHeader
                        title="Shift kasir belum dibuka"
                        description="Buka shift terlebih dulu untuk mengaktifkan transaksi, keranjang, dan cash closing."
                    />

                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                        <Field label="Modal Awal" error={errors?.opening_cash}>
                            <Input
                                type="number"
                                min="0"
                                value={openingCashInput}
                                onChange={(event) => setOpeningCashInput(event.target.value)}
                                className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                placeholder="0"
                            />
                        </Field>
                        <Field label="Catatan">
                            <Input
                                type="text"
                                value={shiftNotesInput}
                                onChange={(event) => setShiftNotesInput(event.target.value)}
                                className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                placeholder="Opsional"
                            />
                        </Field>
                    </div>

                    {warehouses.length > 1 && (
                        <Field
                            className="mt-4"
                            label="Gudang"
                            error={errors?.warehouse_id}
                        >
                            <Select
                                value={shiftWarehouseId}
                                onChange={(event) =>
                                    setShiftWarehouseId(event.target.value)
                                }
                                className="h-12 w-full"
                            >
                                {warehouses.map((warehouse) => (
                                    <option key={warehouse.id} value={warehouse.id}>
                                        {warehouse.code} — {warehouse.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        {canOpenShift && (
                            <Button
                                type="button"
                                size="lg"
                                onClick={handleOpenShift}
                                className="rounded-2xl px-5"
                            >
                                <IconWallet size={18} />
                                <span>Buka Shift Sekarang</span>
                            </Button>
                        )}
                        <Button
                            type="button"
                            size="lg"
                            variant="secondary"
                            onClick={() => router.visit(route("cashier-shifts.index"))}
                            className="rounded-2xl px-5"
                        >
                            <span>Lihat Histori Shift</span>
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}