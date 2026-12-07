import Button, { IconButton } from "@/Components/UI/Button";
import Combobox from "@/Components/UI/Combobox";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import { IconSearch, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function InsightsFilters({
    showFilters,
    filterData,
    cashiers,
    customers,
    categories,
    selectedCashier,
    selectedCustomer,
    selectedCategory,
    setSelectedCashier,
    setSelectedCustomer,
    setSelectedCategory,
    handleChange,
    applyFilters,
    resetFilters,
    hasActiveFilters,
}) {
    const { t } = useTranslation();
    if (!showFilters) {
        return null;
    }

    return (
        <div
            data-tour="reports-filters"
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
            <form onSubmit={applyFilters}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <Field label={t("reports.sales.startDate")}>
                        <DateInput
                            value={filterData.start_date}
                            onChange={(event) =>
                                handleChange("start_date", event.target.value)
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label={t("reports.sales.endDate")}>
                        <DateInput
                            value={filterData.end_date}
                            onChange={(event) =>
                                handleChange("end_date", event.target.value)
                            }
                            className="h-11"
                        />
                    </Field>
                    <Combobox
                        label={t("common.labels.cashier")}
                        options={cashiers}
                        value={selectedCashier}
                        onChange={(value) => {
                            setSelectedCashier(value);
                            handleChange("cashier_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder={t("reports.allCashiers")}
                    />
                    <Combobox
                        label={t("customers.title")}
                        options={customers}
                        value={selectedCustomer}
                        onChange={(value) => {
                            setSelectedCustomer(value);
                            handleChange("customer_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder={t("reports.allCustomers")}
                    />
                    <Combobox
                        label={t("common.labels.category")}
                        options={categories}
                        value={selectedCategory}
                        onChange={(value) => {
                            setSelectedCategory(value);
                            handleChange("category_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder={t("reports.insights.allCategories")}
                    />
                </div>
                <div className="mt-4 flex justify-end gap-2">
                    {hasActiveFilters && (
                        <IconButton
                            label={t("reports.resetFilter")}
                            variant="secondary"
                            onClick={resetFilters}
                        >
                            <IconX size={18} />
                        </IconButton>
                    )}
                    <Button type="submit">
                        <IconSearch size={18} />
                        Terapkan
                    </Button>
                </div>
            </form>
        </div>
    );
}