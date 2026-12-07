import Card from "@/Components/UI/Card";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Select from "@/Components/UI/Select";
import FormButton, { IconButton } from "@/Components/UI/Button";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function BundleSection({
    data,
    setData,
    updateArrayRow,
    addRow,
    removeRow,
    products,
}) {
    const { t } = useTranslation();
    if (data.kind !== "bundle_price") {
        return null;
    }

    return (
        <Card
            title={t("pricingRules.bundlePrice")}
            description={t("pricingRules.bundlePriceDesc")}
        >
            <div className="mb-4">
                <Field label={t("pricingRules.bundlePriceLabel")}>
                    <Input
                        type="number"
                        min="1"
                        value={data.discount_value}
                        onChange={(event) =>
                            setData("discount_value", event.target.value)
                        }
                    />
                </Field>
            </div>
            <div className="space-y-3">
                {data.bundle_items.map((row, index) => (
                    <div
                        key={`bundle-item-${index}`}
                        className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_160px_48px] dark:border-slate-700 dark:bg-slate-800"
                    >
                        <Select
                            value={row.product_id}
                            onChange={(event) =>
                                updateArrayRow(
                                    "bundle_items",
                                    index,
                                    "product_id",
                                    event.target.value
                                )
                            }
                            aria-label={t("pricingRules.bundleProductAria")}
                        >
                            <option value="">{t("pricingRules.selectProduct")}</option>
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.title}
                                </option>
                            ))}
                        </Select>
                        <Input
                            type="number"
                            min="1"
                            value={row.quantity}
                            onChange={(event) =>
                                updateArrayRow(
                                    "bundle_items",
                                    index,
                                    "quantity",
                                    event.target.value
                                )
                            }
                            placeholder={t("common.labels.quantity")}
                            aria-label={t("pricingRules.bundleQtyAria")}
                        />
                        <IconButton
                            label={t("pricingRules.removeBundleItem")}
                            variant="secondary"
                            onClick={() => removeRow("bundle_items", index)}
                            className="h-11 w-11 border-danger-200 bg-danger-50 text-danger-600 dark:border-danger-900/50 dark:bg-danger-950/40 dark:text-danger-300"
                        >
                            <IconTrash size={16} />
                        </IconButton>
                    </div>
                ))}
                <FormButton
                    variant="secondary"
                    onClick={() =>
                        addRow("bundle_items", {
                            product_id: "",
                            quantity: "1",
                            sort_order: String(data.bundle_items.length),
                        })
                    }
                >
                    <IconPlus size={16} />
                    Tambah Item Bundle
                </FormButton>
            </div>
        </Card>
    );
}