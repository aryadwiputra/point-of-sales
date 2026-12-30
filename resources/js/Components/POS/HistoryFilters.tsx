import Button, { IconButton } from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import DateInput from "@/Components/UI/DateInput";
import Select from "@/Components/UI/Select";
import { IconSearch, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function HistoryFilters({
    showFilters,
    filterData,
    warehouses,
    hasActiveFilters,
    onChange,
    onApply,
    onReset,
}) {
    const { t } = useTranslation();
    if (!showFilters) return null;

    const SOURCE_OPTIONS = [
        { value: "pos", label: t("transactions.sourcePos") },
        { value: "dine_in", label: t("transactions.sourceDineIn") },
        { value: "api", label: t("transactions.sourceApi") },
    ];

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 animate-slide-up">
            <form onSubmit={onApply}>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Field label={t("transactions.invoice")}>
                        <Input
                            type="text"
                            placeholder={t("reports.invoicePlaceholder")}
                            value={filterData.invoice}
                            onChange={(e) =>
                                onChange(
                                    "invoice",
                                    e.target.value
                                )
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("transactions.dateFrom")}>
                        <DateInput
                            value={filterData.start_date}
                            onChange={(e) =>
                                onChange(
                                    "start_date",
                                    e.target.value
                                )
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("transactions.dateTo")}>
                        <DateInput
                            value={filterData.end_date}
                            onChange={(e) =>
                                onChange(
                                    "end_date",
                                    e.target.value
                                )
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("transactions.warehouseBranch")}>
                        <Select
                            value={filterData.warehouse_id}
                            onChange={(e) => onChange("warehouse_id", e.target.value)}
                            className="h-11"
                        >
                            <option value="">{t("transactions.noWarehouse")}</option>
                            {warehouses.map((w) => (
                                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                            ))}
                        </Select>
                    </Field>
                    <Field label={t("transactions.sourceLabel")}>
                        <Select
                            value={filterData.source}
                            onChange={(e) => onChange("source", e.target.value)}
                            className="h-11"
                        >
                            <option value="">{t("transactions.allSources")}</option>
                            {SOURCE_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </Select>
                    </Field>
                    <div className="flex items-end gap-2">
                        <Button type="submit" className="flex-1">
                            <IconSearch size={18} />
                            <span>{t("common.buttons.search")}</span>
                        </Button>
                        {hasActiveFilters && (
                            <IconButton
                                label={t("common.buttons.reset")}
                                variant="secondary"
                                onClick={onReset}
                            >
                                <IconX size={18} />
                            </IconButton>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
}