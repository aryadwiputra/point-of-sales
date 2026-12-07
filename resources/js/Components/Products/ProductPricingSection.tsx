import { IconCurrencyDollar, IconPackages } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { ProductFormData } from "./ProductForm";
import type { ProductEntity } from "@/Types";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Label from "@/Components/UI/Label";
import Radio from "@/Components/UI/Radio";
import { useTranslation } from "react-i18next";

type ProductPricingSectionProps = {
    data: ProductFormData;
    setData: (key: string, value: unknown) => void;
    errors: Record<string, string>;
    product?: ProductEntity | null;
    isEdit?: boolean;
    children?: ReactNode;
};

export default function ProductPricingSection({
    data,
    setData,
    errors,
    product,
    isEdit = false,
    children,
}: ProductPricingSectionProps) {
    const { t } = useTranslation();
    const toggleComposite = (checked) => {
        setData("is_composite", checked);
        if (checked) setData("units", []);
    };

    const showProfit =
        Number(data.buy_price) > 0 &&
        Number(data.sell_price) > 0 &&
        (!isEdit || !data.is_composite);

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                <IconCurrencyDollar size={18} />
                {isEdit ? t("products.pricingEdit") : t("products.pricingCreate")}
            </h3>
            <label className="flex items-center gap-2 mb-4 cursor-pointer">
                <Checkbox
                    id="is_composite"
                    checked={data.is_composite}
                    onChange={(e) => toggleComposite(e.target.checked)}
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <IconPackages size={16} />{t("products.compositeHint")}</span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer mt-4">
                <Checkbox
                    id="track_stock"
                    checked={data.track_stock}
                    onChange={(e) => setData("track_stock", e.target.checked)}
                    className="mt-0.5"
                />
                <span>
                    <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">{t("products.trackStock")}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{t("products.trackStockHint")}</span>
                </span>
            </label>
            {isEdit ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label={t("products.buyPrice")} error={errors.buy_price}>
                        <Input
                            type="number"
                            value={data.buy_price}
                            onChange={(e) =>
                                setData("buy_price", e.target.value)
                            }
                            placeholder="0"
                        />
                    </Field>
                    <Field label={t("products.sellPrice")} error={errors.sell_price}>
                        <Input
                            type="number"
                            value={data.is_composite ? "" : data.sell_price}
                            disabled={data.is_composite}
                            onChange={(e) =>
                                setData("sell_price", e.target.value)
                            }
                            placeholder={
                                data.is_composite
                                    ? t("products.autoFromComponents")
                                    : "0"
                            }
                        />
                    </Field>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label={t("products.buyPrice")} error={errors.buy_price}>
                        <Input
                            type="number"
                            value={data.buy_price}
                            onChange={(e) =>
                                setData("buy_price", e.target.value)
                            }
                            placeholder="0"
                        />
                    </Field>
                    <Field label={t("products.sellPrice")} error={errors.sell_price}>
                        <Input
                            type="number"
                            value={data.is_composite ? "" : data.sell_price}
                            disabled={data.is_composite}
                            onChange={(e) =>
                                setData("sell_price", e.target.value)
                            }
                            placeholder={
                                data.is_composite
                                    ? t("products.autoFromComponents")
                                    : "0"
                            }
                        />
                    </Field>
                    <Field label={t("products.stock")} error={errors.stock}>
                        <Input
                            type="number"
                            value={data.is_composite ? "" : data.stock}
                            disabled={data.is_composite || !data.track_stock}
                            onChange={(e) => setData("stock", e.target.value)}
                            placeholder={
                                data.is_composite
                                    ? t("products.stockFromComponents")
                                    : "0"
                            }
                        />
                    </Field>
                </div>
            )}

            {isEdit && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {data.is_composite
                            ? t("products.compositeStock")
                            : t("products.currentStock")}
                    </p>
                    <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                        {data.is_composite
                            ? t("products.calculatedFromComponents")
                            : product?.stock}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Perubahan stok dilakukan melalui transaksi atau stock
                        opname.
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <Field label={t("products.minStockFull")} error={errors.min_stock}>
                    <Input
                        type="number"
                        value={data.min_stock}
                        onChange={(e) => setData("min_stock", e.target.value)}
                        placeholder="0"
                    />
                </Field>
                <Field label={t("products.maxStockFull")} error={errors.max_stock}>
                    <Input
                        type="number"
                        value={data.max_stock}
                        onChange={(e) => setData("max_stock", e.target.value)}
                        placeholder="0"
                    />
                </Field>
                <p className="sm:col-span-2 text-xs text-slate-500 dark:text-slate-400">
                    Dipakai untuk reorder point: saat stok menyentuh minimum,
                    draft purchase order otomatis dibuat oleh sistem
                    (reorder:generate harian).
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                    <Label
                        id="tax-type-label"
                        className="mb-2 dark:text-slate-300"
                    >{t("products.taxType")}</Label>
                    <div
                        className="flex gap-4"
                        role="radiogroup"
                        aria-labelledby="tax-type-label"
                    >
                        <label className="flex items-center gap-2 text-sm">
                            <Radio
                                aria-label={t("products.taxExclusive")}
                                name="tax_type"
                                value="exclusive"
                                checked={data.tax_type === "exclusive"}
                                onChange={(e) =>
                                    setData("tax_type", e.target.value)
                                }
                            />{t("products.taxExclusive")}</label>
                        <label className="flex items-center gap-2 text-sm">
                            <Radio
                                aria-label={t("products.taxInclusive")}
                                name="tax_type"
                                value="inclusive"
                                checked={data.tax_type === "inclusive"}
                                onChange={(e) =>
                                    setData("tax_type", e.target.value)
                                }
                            />{t("products.taxInclusive")}</label>
                    </div>
                    {errors.tax_type && (
                        <p className="text-xs text-danger-500 dark:text-danger-400 mt-1">
                            {errors.tax_type}
                        </p>
                    )}
                </div>
                <Field
                    label={t("products.taxRatePercent")}
                    error={errors.tax_rate}
                >
                    <Input
                        type="number"
                        value={data.tax_rate}
                        onChange={(e) => setData("tax_rate", e.target.value)}
                        placeholder="11"
                    />
                </Field>
            </div>

            {showProfit && (
                <div className="mt-4 p-4 rounded-xl bg-success-50 dark:bg-success-950/30 border border-success-200 dark:border-success-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-success-700 dark:text-success-400 font-medium">{t("products.profitEstimate")}</p>
                            <p className="text-2xl font-bold text-success-600 dark:text-success-500 mt-1">
                                + Rp{" "}
                                {(
                                    Number(data.sell_price) - Number(data.buy_price)
                                ).toLocaleString("id-ID")}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm text-success-700 dark:text-success-400 font-medium">{t("common.labels.margin")}</p>
                            <p className="text-xl font-bold text-success-600 dark:text-success-500 mt-1">
                                {(
                                    ((Number(data.sell_price) - Number(data.buy_price)) /
                                        Number(data.buy_price)) *
                                    100
                                ).toFixed(1)}
                                %
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {children}
        </div>
    );
}