import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { IconArmchair, IconX } from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import Label from "@/Components/UI/Label";
import Select from "@/Components/UI/Select";
import { formatCurrency } from "@/Utils/format";

export default function TableSelector({
    tables = [],
    sessions = [],
    selectedTable,
    selectedBillId,
    onSelectTable,
    onSelectBill,
    onClear,
}) {
    const { t } = useTranslation();
    const openSessions = useMemo(
        () => Object.fromEntries((sessions ?? []).map((session) => [session.dine_table_id, session])),
        [sessions]
    );
    const selectedSession = selectedTable ? openSessions[selectedTable.id] : null;
    const openBills = (selectedSession?.bills ?? []).filter((bill) => bill.status === "open");

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <Label>Mode Meja (Dine-In)</Label>
                {selectedTable && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClear}
                        className="text-xs text-slate-500"
                    >
                        <IconX size={14} /> Lepas meja
                    </Button>
                )}
            </div>

            <Select
                value={selectedTable?.id ?? ""}
                onChange={(event) => {
                    const table = tables.find((candidate) => String(candidate.id) === event.target.value);
                    onSelectTable(table ?? null);
                }}
                className="w-full"
                aria-label={t("transactions.tableMode")}
            >
                <option value="">{t("transactions.regularTransaction")}</option>
                {tables.map((table) => {
                    const session = openSessions[table.id];
                    return (
                        <option key={table.id} value={table.id}>
                            {table.name} · {session ? t("transactions.occupied") : t("transactions.available")}
                        </option>
                    );
                })}
            </Select>

            {selectedTable && (
                <div className="flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-sm text-primary-700 dark:bg-primary-950/30 dark:text-primary-300">
                    <IconArmchair size={16} />
                    <span className="font-medium">{selectedTable.name}</span>
                    {selectedSession && (
                        <span className="text-xs text-primary-600 dark:text-primary-400">
                            {selectedSession.bills?.length ?? 0} bill
                        </span>
                    )}
                </div>
            )}

            {selectedTable && (
                <div>
                    <Label className="mb-1 text-xs text-slate-600 dark:text-slate-400">
                        Kirim ke Bill
                    </Label>
                    <Select
                        value={selectedBillId ?? ""}
                        onChange={(event) => onSelectBill(Number(event.target.value) || null)}
                        className="w-full"
                        aria-label={t("transactions.sendToBill")}
                    >
                        <option value="">{t("transactions.selectBillOption")}</option>
                        {openBills.map((bill) => (
                            <option key={bill.id} value={bill.id}>
                                Bill {bill.sequence} · {formatCurrency(bill.grand_total)}
                            </option>
                        ))}
                    </Select>
                    {openBills.length === 0 && (
                        <p className="mt-1 text-xs text-warning-600">Meja belum memiliki bill terbuka.</p>
                    )}
                </div>
            )}
        </div>
    );
}