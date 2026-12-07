
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import Button from "@/Components/UI/Button";
import Field from "@/Components/UI/Field";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import { IconArrowLeft, IconClipboardCheck } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Create({ warehouses = [] }) {
    const { t } = useTranslation();
    const { errors } = usePage().props;
    const { data, setData, post, processing } = useForm({
        notes: "",
        warehouse_id: warehouses.length > 0 ? warehouses[0].id : "",
    });

    const submit = (event) => {
        event.preventDefault();

        post(route("stock-opnames.store"), {
            onError: () => toast.error(t("stockOpnames.createFailed")),
        });
    };

    return (
        <>
            <Head title={t("stockOpnames.createTitle")} />

            <div className="mb-6">
                <Link
                    href={route("stock-opnames.index")}
                    className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600"
                >
                    <IconArrowLeft size={16} />{t("stockOpnames.backToList")}</Link>
                <PageHeader title={t("stockOpnames.createSessionTitle")} />
            </div>

            <form onSubmit={submit} className="max-w-3xl">
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-4">
                        <Field label={t("stockOpnames.warehouseBranch")}>
                            <Select
                                value={data.warehouse_id}
                                onChange={(e) => setData("warehouse_id", e.target.value)}
                                className="h-11"
                            >
                                {warehouses.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.code} — {w.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>

                    <Field label={t("stockOpnames.sessionNotes")} error={errors.notes}>
                        <Textarea
                            placeholder={t("stockOpnames.sessionNotesPlaceholder")}
                            value={data.notes}
                            onChange={(event) => setData("notes", event.target.value)}
                            rows={5}
                        />
                    </Field>

                    <div className="mt-5 flex justify-end">
                        <Button
                            type="submit"
                            loading={processing}
                            disabled={processing}
                        >
                            <IconClipboardCheck size={18} />
                            {processing ? t("common.labels.saving") : t("stockOpnames.createSessionButton")}
                        </Button>
                    </div>
                </div>
            </form>
        </>
    );
}

Create.layout = (page) => <DashboardLayout children={page} />;
