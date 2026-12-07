import { IconPackages, IconTrash } from "@tabler/icons-react";
import type { ProductFormData } from "./ProductForm";
import type { ProductEntity } from "@/Types";
import Button, { IconButton } from "@/Components/UI/Button";
import Combobox from "@/Components/UI/Combobox";
import FieldError from "@/Components/UI/FieldError";
import Input from "@/Components/UI/Input";
import { useTranslation } from "react-i18next";

import { formatCurrency } from "@/Utils/format";
type ProductComponentsSectionProps = {
    data: ProductFormData;
    setData: (key: string, value: unknown) => void;
    products: ProductEntity[];
    errors: Record<string, string>;
    product?: ProductEntity | null;
    embedded?: boolean;
};

export default function ProductComponentsSection({
    data,
    setData,
    products,
    errors,
    product,
    embedded = false,
}: ProductComponentsSectionProps) {
    const { t } = useTranslation();
    const addComponent = () => {
        setData("components", [
            ...data.components,
            { component_product_id: "", qty: 1 },
        ]);
    };

    const updateComponent = (index, field, value) => {
        const components = data.components.map((c, i) =>
            i === index ? { ...c, [field]: value } : c
        );
        setData("components", components);
    };

    const removeComponent = (index) => {
        setData(
            "components",
            data.components.filter((_, i) => i !== index)
        );
    };

    const excludeProductId = product?.id;
    const availableProducts = (selectedIndex) =>
        products.filter(
            (p) =>
                !p.is_composite &&
                (excludeProductId === undefined || p.id !== excludeProductId) &&
                !data.components.some(
                    (c, i) =>
                        i !== selectedIndex &&
                        c.component_product_id === p.id
                )
        );

    const estimatedSellPrice = data.is_composite
        ? data.components.reduce((total, c) => {
              const componentProduct = products.find(
                  (p) => p.id === Number(c.component_product_id)
              );
              return componentProduct
                  ? total + componentProduct.sell_price * (Number(c.qty) || 0)
                  : total;
          }, 0)
        : data.sell_price;

    return (
        <div
            className={
                embedded
                    ? "mt-4"
                    : "bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5"
            }
        >
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <IconPackages size={18} />{t("products.componentsTitle")}</h3>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={addComponent}
                >
                    + Tambah Komponen
                </Button>
            </div>
            {errors.components && (
                <p className="text-sm text-danger-600 mb-2">
                    {errors.components}
                </p>
            )}
            {data.components.length === 0 && (
                <p className="text-sm text-slate-500">
                    Belum ada komponen. Stok dan harga jual dihitung otomatis dari
                    komponen.
                </p>
            )}
            <div className="space-y-3">
                {data.components.map((component, index) => (
                    <div key={index} className="flex items-end gap-3">
                        <div className="flex-1">
                            <Combobox
                                label={`Produk komponen ${index + 1}`}
                                options={availableProducts(index)}
                                value={
                                    products.find(
                                        (p) =>
                                            p.id ===
                                            Number(
                                                component.component_product_id
                                            )
                                    ) || null
                                }
                                onChange={(value) =>
                                    updateComponent(
                                        index,
                                        "component_product_id",
                                        value?.id ?? ""
                                    )
                                }
                                displayValue={(option) => option?.title ?? ""}
                                getKey={(option) => option.id}
                                placeholder={t("products.selectComponent")}
                                error={
                                    errors[
                                        `components.${index}.component_product_id`
                                    ]
                                }
                            />
                        </div>
                        <div className="w-28">
                            <Input
                                type="number"
                                id={`component-${index}-qty`}
                                min="1"
                                value={component.qty}
                                onChange={(e) =>
                                    updateComponent(
                                        index,
                                        "qty",
                                        e.target.value
                                    )
                                }
                                placeholder={t("products.qty")}
                                aria-label={t("products.componentQty")}
                                invalid={Boolean(
                                    errors[`components.${index}.qty`]
                                )}
                                aria-describedby={
                                    errors[`components.${index}.qty`]
                                        ? `component-${index}-qty-error`
                                        : undefined
                                }
                            />
                            <FieldError id={`component-${index}-qty-error`}>
                                {errors[`components.${index}.qty`]}
                            </FieldError>
                        </div>
                        <IconButton
                            label={`Hapus komponen ${index + 1}`}
                            variant="ghost"
                            size="sm"
                            onClick={() => removeComponent(index)}
                            className="text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/30"
                        >
                            <IconTrash size={18} />
                        </IconButton>
                    </div>
                ))}
            </div>
            {data.is_composite && Number(estimatedSellPrice) > 0 && (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                    Estimasi harga jual dari komponen:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {formatCurrency(Number(estimatedSellPrice))}
                    </span>
                </p>
            )}
        </div>
    );
}