import { IconPhoto } from "@tabler/icons-react";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import { useTranslation } from "react-i18next";

export default function ProductImageSection({ imagePreview, label, error, onChange }) {
    const { t } = useTranslation();
    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                <IconPhoto size={18} />{t("products.imageTitle")}</h3>
            <div className="aspect-square rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden mb-4">
                {imagePreview ? (
                    <img
                        src={imagePreview}
                        alt={t("common.labels.preview")}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="text-center p-6">
                        <IconPhoto
                            size={48}
                            className="mx-auto text-slate-400 mb-2"
                        />
                        <p className="text-sm text-slate-500">{t("products.noImage")}</p>
                    </div>
                )}
            </div>
            <Field label={label} error={error}>
                <Input type="file" onChange={onChange} accept="image/*" />
            </Field>
        </div>
    );
}