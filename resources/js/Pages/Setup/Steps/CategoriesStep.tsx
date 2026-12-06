import Button from "@/Components/UI/Button";
import Input from "@/Components/UI/Input";
import { IconCheck, IconPlus, IconX } from "@tabler/icons-react";

export default function CategoriesStep({
    selectedType,
    data,
    errors,
    customCategory,
    setCustomCategory,
    addCustomCategory,
    toggleCategory,
    t,
}) {
    const categoryValue = (category) =>
        `__setup:${data.business_type}:${category}`;

    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-300">
                {t("setup.categories.hint")}
            </p>
            <div className="flex flex-wrap gap-2">
                {(selectedType?.categories ?? []).map((category) => {
                    const name = t(
                        `setup.categoryOptions.${selectedType.key}.${category}`,
                    );
                    const value = categoryValue(category);

                    return (
                        <CategoryChip
                            key={category}
                            name={name}
                            active={data.categories.includes(value)}
                            onClick={() => toggleCategory(value)}
                        />
                    );
                })}
            </div>
            {data.categories.filter(
                (c) =>
                    !selectedType?.categories.some(
                        (category) => categoryValue(category) === c,
                    ),
            ).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {data.categories
                        .filter(
                            (c) =>
                                !selectedType?.categories.some(
                                    (category) =>
                                        categoryValue(category) === c,
                                ),
                        )
                        .map((name) => (
                            <CategoryChip
                                key={name}
                                name={name}
                                active
                                onClick={() => toggleCategory(name)}
                            />
                        ))}
                </div>
            )}
            <div className="flex gap-2">
                <Input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            e.stopPropagation();
                            addCustomCategory();
                        }
                    }}
                    placeholder={t("setup.categories.placeholder")}
                    aria-label={t("setup.categories.placeholder")}
                />
                <Button
                    type="button"
                    onClick={addCustomCategory}
                    className="shrink-0 rounded-xl"
                >
                    <IconPlus size={16} />
                    {t("setup.categories.add")}
                </Button>
            </div>
            {errors.categories && (
                <p className="text-sm text-danger-600">{errors.categories}</p>
            )}
        </>
    );
}

function CategoryChip({ name, active, onClick }) {
    return (
        <Button
            type="button"
            variant={active ? "primary" : "ghost"}
            size="sm"
            onClick={onClick}
            className={`rounded-full border px-3.5 ${
                active
                    ? "border-primary-500"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-300"
            }`}
        >
            {active && <IconCheck size={14} />}
            {name}
            {active && <IconX size={14} className="opacity-60" />}
        </Button>
    );
}