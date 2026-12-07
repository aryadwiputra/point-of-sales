import { IconRulerMeasure, IconTrash } from "@tabler/icons-react";
import Button, { IconButton } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Combobox from "@/Components/UI/Combobox";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import { useTranslation } from "react-i18next";

export default function ProductUnitsSection({ data, setData, units, errors }) {
    const { t } = useTranslation();
    const addUnitRow = () => {
        const firstUnused = units.find(
            (u) => !data.units.some((row) => row.unit_id === u.id)
        );
        if (!firstUnused) return;
        setData("units", [
            ...data.units,
            {
                unit_id: firstUnused.id,
                is_base: data.units.length === 0,
                conversion_factor: data.units.length === 0 ? 1 : "",
                sell_price: "",
                barcode: "",
            },
        ]);
    };

    const updateUnitRow = (index, field, value) => {
        const rows = data.units.map((r, i) =>
            i === index ? { ...r, [field]: value } : r
        );
        if (field === "is_base" && value) {
            rows.forEach((r, i) => {
                if (i !== index) r.is_base = false;
            });
        }
        setData("units", rows);
    };

    const removeUnitRow = (index) => {
        setData("units", data.units.filter((_, i) => i !== index));
    };

    const availableUnits = (selectedIndex) =>
        units.filter(
            (u) =>
                !data.units.some(
                    (r, i) => i !== selectedIndex && r.unit_id === u.id
                )
        );

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <IconRulerMeasure size={18} />{t("products.unit")}</h3>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={addUnitRow}
                    disabled={data.units.length >= units.length}
                >
                    + Tambah Satuan
                </Button>
            </div>
            {errors.units && (
                <p className="text-sm text-danger-600 mb-2">{errors.units}</p>
            )}
            {data.units.length === 0 && (
                <p className="text-sm text-slate-500">
                    Satuan dasar otomatis dibuat jika tidak ditambahkan. Tambahkan
                    satuan (box, kg, dll) untuk penjualan multi-satuan.
                </p>
            )}
            <div className="space-y-3">
                {data.units.map((row, index) => (
                    <div key={index} className="flex items-end gap-3">
                        <div className="flex-1">
                            <Combobox
                                label={`Satuan ${index + 1}`}
                                options={availableUnits(index)}
                                value={
                                    units.find((u) => u.id === row.unit_id) ||
                                    null
                                }
                                onChange={(value) =>
                                    updateUnitRow(
                                        index,
                                        "unit_id",
                                        value?.id ?? ""
                                    )
                                }
                                displayValue={(option) => option?.code ?? ""}
                                getKey={(option) => option.id}
                                placeholder={t("products.selectUnit")}
                                error={errors[`units.${index}.unit_id`]}
                            />
                        </div>
                        <div className="w-36">
                            <Input
                                type="number"
                                id={`unit-${index}-conversion-factor`}
                                min="0.0001"
                                step="0.0001"
                                value={row.conversion_factor}
                                onChange={(e) =>
                                    updateUnitRow(
                                        index,
                                        "conversion_factor",
                                        e.target.value
                                    )
                                }
                                placeholder={t("products.conversion")}
                                disabled={row.is_base}
                                aria-label={t("products.conversionLabel")}
                                invalid={Boolean(
                                    errors[
                                        `units.${index}.conversion_factor`
                                    ]
                                )}
                                aria-describedby={
                                    errors[
                                        `units.${index}.conversion_factor`
                                    ]
                                        ? `unit-${index}-conversion-factor-error`
                                        : undefined
                                }
                            />
                            <FieldError
                                id={`unit-${index}-conversion-factor-error`}
                            >
                                {
                                    errors[
                                        `units.${index}.conversion_factor`
                                    ]
                                }
                            </FieldError>
                        </div>
                        <div className="w-40">
                            <Input
                                type="number"
                                id={`unit-${index}-sell-price`}
                                min="0"
                                value={row.sell_price}
                                onChange={(e) =>
                                    updateUnitRow(
                                        index,
                                        "sell_price",
                                        e.target.value
                                    )
                                }
                                placeholder={t("products.sellPriceLower")}
                                aria-label={t("products.unitSellPrice")}
                                invalid={Boolean(
                                    errors[`units.${index}.sell_price`]
                                )}
                                aria-describedby={
                                    errors[`units.${index}.sell_price`]
                                        ? `unit-${index}-sell-price-error`
                                        : undefined
                                }
                            />
                            <FieldError id={`unit-${index}-sell-price-error`}>
                                {errors[`units.${index}.sell_price`]}
                            </FieldError>
                        </div>
                        <div className="w-44">
                            <Input
                                type="text"
                                id={`unit-${index}-barcode`}
                                value={row.barcode}
                                onChange={(e) =>
                                    updateUnitRow(
                                        index,
                                        "barcode",
                                        e.target.value
                                    )
                                }
                                placeholder={t("products.barcodeOptional")}
                                aria-label={t("products.unitBarcode")}
                                invalid={Boolean(
                                    errors[`units.${index}.barcode`]
                                )}
                                aria-describedby={
                                    errors[`units.${index}.barcode`]
                                        ? `unit-${index}-barcode-error`
                                        : undefined
                                }
                            />
                            <FieldError id={`unit-${index}-barcode-error`}>
                                {errors[`units.${index}.barcode`]}
                            </FieldError>
                        </div>
                        <Label
                            htmlFor={`unit-${index}-is-base`}
                            className="!flex items-center gap-1 pb-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
                        >
                            <Checkbox
                                id={`unit-${index}-is-base`}
                                checked={row.is_base}
                                onChange={(e) =>
                                    updateUnitRow(
                                        index,
                                        "is_base",
                                        e.target.checked
                                    )
                                }
                            />{t("products.baseUnit")}</Label>
                        <IconButton
                            label={`Hapus satuan ${index + 1}`}
                            variant="ghost"
                            size="sm"
                            onClick={() => removeUnitRow(index)}
                            className="text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/30"
                        >
                            <IconTrash size={18} />
                        </IconButton>
                    </div>
                ))}
            </div>
        </div>
    );
}