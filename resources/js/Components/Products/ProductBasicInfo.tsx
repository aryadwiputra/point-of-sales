import { IconBarcode } from "@tabler/icons-react";
import Combobox from "@/Components/UI/Combobox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import { useTranslation } from "react-i18next";

export default function ProductBasicInfo({
    categories,
    data,
    setData,
    errors,
    selectedCategory,
    onCategoryChange,
    isEdit = false,
}) {
    const { t } = useTranslation();
    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                <IconBarcode size={18} />{t("products.basicInfo")}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <Combobox
                        label={t("products.category")}
                        options={categories}
                        value={selectedCategory}
                        onChange={onCategoryChange}
                        displayValue={(option) => option?.name ?? ""}
                        getKey={(option) => option.id}
                        placeholder={t("products.selectCategory")}
                        error={errors.category_id}
                    />
                </div>
                <Field label={t("products.barcode")} error={errors.barcode}>
                    <Input
                        type="text"
                        value={data.barcode}
                        onChange={(e) => setData("barcode", e.target.value)}
                        placeholder={
                            isEdit ? t("products.codeEdit") : t("products.codePlaceholder")
                        }
                    />
                </Field>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("products.barcodeHint")}</p>
                <Field label={t("products.sku")} error={errors.sku}>
                    <Input
                        type="text"
                        value={data.sku}
                        onChange={(e) => setData("sku", e.target.value)}
                        placeholder={isEdit ? t("products.skuUnique") : t("products.skuPlaceholder")}
                    />
                </Field>
                <Field label={t("products.productName")} error={errors.title}>
                    <Input
                        type="text"
                        value={data.title}
                        onChange={(e) => setData("title", e.target.value)}
                        placeholder={isEdit ? t("products.nameProduct") : t("products.namePlaceholder")}
                    />
                </Field>
                <div className="md:col-span-2">
                    <Field label={t("common.labels.description")} error={errors.description}>
                        <Textarea
                            placeholder={t("products.descriptionPlaceholder")}
                            onChange={(e) =>
                                setData("description", e.target.value)
                            }
                            value={data.description}
                            rows={3}
                        />
                    </Field>
                </div>
            </div>
        </div>
    );
}