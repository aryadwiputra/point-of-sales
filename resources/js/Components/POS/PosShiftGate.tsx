import { useState } from "react";
import { Head, router } from "@inertiajs/react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/Components/UI/PageHeader";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import { IconWallet } from "@tabler/icons-react";

export default function PosShiftGate({ warehouses, errors, canOpenShift }) {
    const { t } = useTranslation();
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
            <Head title={t("transactions.shiftGate")} />

            <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl items-center justify-center px-4 py-10">
                <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-lg bg-success-100 text-success-700 dark:bg-success-950/40 dark:text-success-300">
                        <IconWallet size={28} />
                    </div>
                    <PageHeader
                        title={t("transactions.shiftNotOpen")}
                        description={t("transactions.shiftGateDesc")}
                    />

                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                        <Field label={t("transactions.openingCash")} error={errors?.opening_cash}>
                            <Input
                                type="number"
                                min="0"
                                value={openingCashInput}
                                onChange={(event) => setOpeningCashInput(event.target.value)}
                                className="h-12 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                placeholder="0"
                            />
                        </Field>
                        <Field label={t("common.labels.note")}>
                            <Input
                                type="text"
                                value={shiftNotesInput}
                                onChange={(event) => setShiftNotesInput(event.target.value)}
                                className="h-12 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                placeholder={t("common.labels.optional")}
                            />
                        </Field>
                    </div>

                    {warehouses.length > 1 && (
                        <Field
                            className="mt-4"
                            label={t("transactions.warehouse")}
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
                                className="rounded-lg px-5"
                            >
                                <IconWallet size={18} />
                                <span>{t("transactions.openShiftNow")}</span>
                            </Button>
                        )}
                        <Button
                            type="button"
                            size="lg"
                            variant="secondary"
                            onClick={() => router.visit(route("cashier-shifts.index"))}
                            className="rounded-lg px-5"
                        >
                            <span>{t("transactions.viewShiftHistory")}</span>
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}