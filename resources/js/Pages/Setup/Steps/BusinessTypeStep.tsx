import Button from "@/Components/UI/Button";

export default function BusinessTypeStep({
    businessTypes,
    data,
    errors,
    setData,
    clearErrors,
    t,
}) {
    return (
        <>
            <p className="text-sm text-slate-600 dark:text-slate-300">
                {t("setup.businessType.hint")}
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
                {businessTypes?.map((type) => (
                    <Button
                        key={type.key}
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setData("business_type", type.key);
                            clearErrors("business_type");
                        }}
                        className={`!h-auto flex-col items-start justify-start p-4 rounded-xl border text-left transition ${
                            data.business_type === type.key
                                ? "border-primary-500 bg-primary-50 dark:bg-primary-950/40"
                                : "border-slate-200 dark:border-slate-700 hover:border-primary-300"
                        }`}
                    >
                        <span className="font-medium text-slate-900 dark:text-white">
                            {t(`setup.businessType.${type.key}`)}
                        </span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {type.categories
                                .map((category) =>
                                    t(
                                        `setup.categoryOptions.${type.key}.${category}`,
                                    ),
                                )
                                .join(", ")}
                        </span>
                    </Button>
                ))}
            </div>
            {errors.business_type && (
                <p className="text-sm text-danger-600">
                    {errors.business_type}
                </p>
            )}
        </>
    );
}