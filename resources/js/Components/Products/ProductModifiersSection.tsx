import ModifierSelector from "@/Components/POS/ModifierSelector";
import { useTranslation } from "react-i18next";

export default function ProductModifiersSection({
    modifierGroups,
    data,
    setData,
    errors,
}) {
    const { t } = useTranslation();
    const handleModifierOverride = (modifierId, value) => {
        setData((current) => {
            const next = { ...current.modifier_overrides };

            if (value === "") {
                delete next[modifierId];
            } else {
                next[modifierId] = parseInt(value) || 0;
            }

            return { ...current, modifier_overrides: next };
        });
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t("products.modifier")}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Pilih grup opsi yang tersedia untuk produk ini. Harga khusus menimpa
                    harga global opsi.
                </p>
            </div>

            <ModifierSelector
                groups={modifierGroups}
                selectedGroups={data.modifier_groups}
                overrides={data.modifier_overrides}
                onChangeGroups={(groups) => setData("modifier_groups", groups)}
                onChangeOverride={handleModifierOverride}
                error={errors.modifier_groups}
            />
        </div>
    );
}