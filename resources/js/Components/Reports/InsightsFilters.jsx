import Button, { IconButton } from "@/Components/UI/Button";
import Combobox from "@/Components/UI/Combobox";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import { IconSearch, IconX } from "@tabler/icons-react";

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
    if (!showFilters) {
        return null;
    }

    return (
        <div
            data-tour="reports-filters"
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
            <form onSubmit={applyFilters}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    <Field label="Tanggal Mulai">
                        <DateInput
                            value={filterData.start_date}
                            onChange={(event) =>
                                handleChange("start_date", event.target.value)
                            }
                            className="h-11"
                        />
                    </Field>
                    <Field label="Tanggal Akhir">
                        <DateInput
                            value={filterData.end_date}
                            onChange={(event) =>
                                handleChange("end_date", event.target.value)
                            }
                            className="h-11"
                        />
                    </Field>
                    <Combobox
                        label="Kasir"
                        options={cashiers}
                        value={selectedCashier}
                        onChange={(value) => {
                            setSelectedCashier(value);
                            handleChange("cashier_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder="Semua kasir"
                    />
                    <Combobox
                        label="Pelanggan"
                        options={customers}
                        value={selectedCustomer}
                        onChange={(value) => {
                            setSelectedCustomer(value);
                            handleChange("customer_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder="Semua pelanggan"
                    />
                    <Combobox
                        label="Kategori"
                        options={categories}
                        value={selectedCategory}
                        onChange={(value) => {
                            setSelectedCategory(value);
                            handleChange("category_id", value ? String(value.id) : "");
                        }}
                        displayValue={(option) => option.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder="Semua kategori"
                    />
                </div>
                <div className="mt-4 flex justify-end gap-2">
                    {hasActiveFilters && (
                        <IconButton
                            label="Reset filter"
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