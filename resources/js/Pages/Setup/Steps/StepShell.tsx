import Button from "@/Components/UI/Button";
import PageHeader from "@/Components/UI/PageHeader";
import {
    IconArrowLeft,
    IconArrowRight,
    IconCheck,
} from "@tabler/icons-react";

export default function StepShell({
    step,
    steps,
    icons,
    t,
    onBack,
    onNext,
    onSubmit,
    processing,
    children,
}) {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-8">
            <div className="mb-8">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    {t("setup.step", {
                        current: step + 1,
                        total: steps.length,
                    })}
                </p>
                <div className="flex items-center gap-2">
                    {steps.map((key, i) => {
                        const Icon = icons[i];

                        return (
                            <div
                                key={key}
                                className="flex-1 flex items-center gap-2"
                            >
                                <div
                                    className={`flex items-center justify-center w-9 h-9 rounded-full shrink-0 ${
                                        i < step
                                            ? "bg-success-500 text-white"
                                            : i === step
                                              ? "bg-primary-500 text-white"
                                              : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                                    }`}
                                >
                                    {i < step ? (
                                        <IconCheck size={16} />
                                    ) : (
                                        <Icon size={16} />
                                    )}
                                </div>
                                <span
                                    className={`hidden sm:block text-xs font-medium ${
                                        i === step
                                            ? "text-slate-900 dark:text-white"
                                            : "text-slate-400"
                                    }`}
                                >
                                    {t(`setup.steps.${key}`)}
                                </span>
                                {i < steps.length - 1 && (
                                    <div
                                        className={`flex-1 h-0.5 rounded ${
                                            i < step
                                                ? "bg-success-500"
                                                : "bg-slate-200 dark:bg-slate-800"
                                        }`}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <PageHeader
                title={t(`setup.steps.${steps[step]}`)}
                description={t("setup.subtitle")}
                className="mb-6"
            />

            <div className="space-y-5">
                {children}

                <div className="flex items-center justify-between pt-4">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onBack}
                        disabled={step === 0}
                        className="rounded-xl px-4 text-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        <IconArrowLeft size={16} />
                        {t("setup.back")}
                    </Button>

                    {step < steps.length - 1 ? (
                        <Button
                            type="button"
                            onClick={onNext}
                            className="rounded-xl px-5"
                        >
                            {t("setup.next")}
                            <IconArrowRight size={16} />
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            onClick={onSubmit}
                            loading={processing}
                            className="rounded-xl px-5"
                        >
                            {t("setup.finish")}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}