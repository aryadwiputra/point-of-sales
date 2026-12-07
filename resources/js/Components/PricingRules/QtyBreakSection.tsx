import Card from "@/Components/UI/Card";
import Field from "@/Components/UI/Field";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import FormButton, { IconButton } from "@/Components/UI/Button";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { discountTypeOptions } from "./constants";
import { useTranslation } from "react-i18next";

export default function QtyBreakSection({
    data,
    setData,
    errors,
    updateArrayRow,
    addRow,
    removeRow,
}) {
    const { t } = useTranslation();
    return (
        <>
            {(data.kind === "standard_discount" ||
                data.kind === "qty_break") && (
                <Card
                    title={t("pricingRules.discountRule")}
                    description={t("pricingRules.discountRuleDesc")}
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label={t("pricingRules.discountType")}>
                            <Select
                                value={data.discount_type}
                                onChange={(event) =>
                                    setData("discount_type", event.target.value)
                                }
                            >
                                {discountTypeOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {t(option.key)}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label={t("pricingRules.discountValue")} error={errors.discount_value}>
                            <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={data.discount_value}
                                onChange={(event) =>
                                    setData("discount_value", event.target.value)
                                }
                            />
                        </Field>
                    </div>
                </Card>
            )}

            {data.kind === "qty_break" && (
                <Card
                    title={t("pricingRules.qtyBreakTitle")}
                    description={t("pricingRules.qtyBreakDesc")}
                >
                    <div className="space-y-3">
                        {data.qty_breaks.map((row, index) => (
                            <div
                                key={`qty-break-${index}`}
                                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-4 dark:border-slate-700 dark:bg-slate-800"
                            >
                                <Input
                                    type="number"
                                    min="1"
                                    value={row.min_qty}
                                    onChange={(event) =>
                                        updateArrayRow(
                                            "qty_breaks",
                                            index,
                                            "min_qty",
                                            event.target.value
                                        )
                                    }
                                    placeholder={t("pricingRules.minQty")}
                                    aria-label={t("pricingRules.minQuantityAria")}
                                />
                                <Select
                                    value={row.discount_type}
                                    onChange={(event) =>
                                        updateArrayRow(
                                            "qty_breaks",
                                            index,
                                            "discount_type",
                                            event.target.value
                                        )
                                    }
                                    aria-label={t("pricingRules.discountTypeAria")}
                                >
                                    {discountTypeOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {t(option.key)}
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={row.discount_value}
                                    onChange={(event) =>
                                        updateArrayRow(
                                            "qty_breaks",
                                            index,
                                            "discount_value",
                                            event.target.value
                                        )
                                    }
                                    placeholder={t("pricingRules.value")}
                                    aria-label={t("pricingRules.discountValueAria")}
                                />
                                <IconButton
                                    label={t("pricingRules.removeBreak")}
                                    variant="secondary"
                                    onClick={() => removeRow("qty_breaks", index)}
                                    className="h-11 w-11 border-danger-200 bg-danger-50 text-danger-600 dark:border-danger-900/50 dark:bg-danger-950/40 dark:text-danger-300"
                                >
                                    <IconTrash size={16} />
                                </IconButton>
                            </div>
                        ))}
                        <FormButton
                            variant="secondary"
                            onClick={() =>
                                addRow("qty_breaks", {
                                    min_qty: "1",
                                    discount_type: "fixed_price",
                                    discount_value: "",
                                    sort_order: String(data.qty_breaks.length),
                                })
                            }
                        >
                            <IconPlus size={16} />
                            Tambah Break
                        </FormButton>
                        <FieldError>{errors.qty_breaks}</FieldError>
                    </div>
                </Card>
            )}
        </>
    );
}