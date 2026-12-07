import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, usePage, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconRulerMeasure,
    IconPlus,
    IconPencil,
    IconTrash,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";

export default function Units({ units = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const canCreate = can("units-create");
    const canUpdate = can("units-update");
    const canDelete = can("units-delete");

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState({ code: "", name: "", symbol: "" });
    const [errors, setErrors] = useState<Record<string, string | null>>({});

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const resetForm = () => {
        setForm({ code: "", name: "", symbol: "" });
        setErrors({});
        setEditing(null);
        setShowForm(false);
    };

    const openEdit = (u) => {
        setEditing(u);
        setForm({ code: u.code, name: u.name, symbol: u.symbol });
        setErrors({});
        setShowForm(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setErrors({});

        if (editing) {
            router.put(route("settings.units.update", editing.id), form, {
                onError: (err) => setErrors(err),
                onSuccess: () => resetForm(),
            });
        } else {
            router.post(route("settings.units.store"), form, {
                onError: (err) => setErrors(err),
                onSuccess: () => resetForm(),
            });
        }
    };

    const handleDelete = () => {
        router.delete(route("settings.units.destroy", confirming.id));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("settings.units.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("settings.units.title")}
                description={t("settings.units.description")}
            />

            <div className="max-w-4xl space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {t("settings.units.listTitleCount", { count: units.length })}
                        </h3>
                        {canCreate && (
                            <Button
                                size="sm"
                                onClick={() => { resetForm(); setShowForm(true); }}
                            >
                                <IconPlus size={18} />{t("settings.units.addUnit")}</Button>
                        )}
                    </div>

                    {units.length > 0 ? (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {units.map((u) => (
                                <div key={u.id} className="p-4 flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                        <IconRulerMeasure size={22} className="text-slate-500" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-semibold text-slate-800 dark:text-white truncate">
                                                {u.name}
                                            </p>
                                            <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400">
                                                {u.symbol}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {u.code}
                                            {u.products_count > 0
                                                ? ` • ${t("settings.units.usedByProducts", { count: u.products_count })}`
                                                : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {canUpdate && (
                                            <IconButton
                                                label={`Edit ${u.name}`}
                                                variant="ghost"
                                                onClick={() => openEdit(u)}
                                            >
                                                <IconPencil size={18} />
                                            </IconButton>
                                        )}
                                        {canDelete && u.products_count === 0 && (
                                            <IconButton
                                                label={t("common.a11y.deleteName", { name: u.name })}
                                                variant="ghost"
                                                onClick={() => setConfirming(u)}
                                                className="text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                                            >
                                                <IconTrash size={18} />
                                            </IconButton>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center">
                            <IconRulerMeasure size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-slate-500 dark:text-slate-400">{t("settings.units.empty")}</p>
                        </div>
                    )}
                </div>

                {showForm && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {editing ? t("settings.units.editTitle") : t("settings.units.createTitle")}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Field label={t("common.labels.code")} error={errors.code}>
                                    <Input
                                        placeholder={t("settings.units.codePlaceholder")}
                                        value={form.code}
                                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                                    />
                                </Field>
                                <Field label={t("settings.units.unitName")} error={errors.name}>
                                    <Input
                                        placeholder={t("settings.units.namePlaceholder")}
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    />
                                </Field>
                                <Field label={t("settings.units.symbol")} error={errors.symbol}>
                                    <Input
                                        placeholder={t("settings.units.symbolPlaceholder")}
                                        value={form.symbol}
                                        onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                                    />
                                </Field>
                            </div>
                            <div className="flex items-center gap-3">
                                <Button type="submit">
                                    {editing ? "Update" : t("common.buttons.save")}
                                </Button>
                                <Button variant="secondary" onClick={resetForm}>
                                    {t("common.buttons.cancel")}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t("settings.units.deleteTitle")}
                    description={t("settings.units.deleteDescription", { name: confirming?.name })}
                />
            </div>
        </>
    );
}

Units.layout = (page) => <DashboardLayout children={page} />;