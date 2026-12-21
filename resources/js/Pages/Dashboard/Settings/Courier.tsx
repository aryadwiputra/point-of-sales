import { Head, useForm } from "@inertiajs/react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";

export default function Courier({ settings }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        courier_name: settings.courier_name || "",
        courier_default_fee: settings.courier_default_fee ?? 0,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route("settings.courier.update"), {
            preserveScroll: true,
            onSuccess: () => toast.success(t("settings.courier.saved")),
            onError: () => toast.error(t("common.messages.saveFailed")),
        });
    };

    return (
        <>
            <Head title={t("settings.courier.title")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("settings.courier.title")}
                    description={t("settings.courier.subtitle")}
                />

                <form
                    onSubmit={submit}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 max-w-lg"
                >
                    <Field
                        label={t("settings.courier.name")}
                        error={errors.courier_name}
                        hint={t("settings.courier.nameHint")}
                    >
                        <Input
                            value={data.courier_name}
                            onChange={(e) => setData("courier_name", e.target.value)}
                            placeholder={t("settings.courier.namePlaceholder")}
                        />
                    </Field>

                    <Field
                        label={t("settings.courier.defaultFee")}
                        error={errors.courier_default_fee}
                        hint={t("settings.courier.defaultFeeHint")}
                    >
                        <Input
                            type="number"
                            min="0"
                            step="500"
                            value={data.courier_default_fee}
                            onChange={(e) =>
                                setData(
                                    "courier_default_fee",
                                    e.target.value === ""
                                        ? ""
                                        : Number(e.target.value.replace(/[^\d]/g, ""))
                                )
                            }
                        />
                    </Field>

                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t("settings.courier.note")}
                    </p>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button type="submit" disabled={processing} loading={processing}>
                            {processing
                                ? t("common.buttons.saving")
                                : t("settings.genericSaveSettings")}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}