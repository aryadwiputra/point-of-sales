import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, usePage, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import {
    IconBuildingWarehouse,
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
import Select from "@/Components/UI/Select";
import Switch from "@/Components/UI/Switch";
import Textarea from "@/Components/UI/Textarea";

export default function Warehouses({ warehouses = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const canCreate = can("warehouses-create");
    const canUpdate = can("warehouses-update");
    const canDelete = can("warehouses-delete");

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState({
        code: "",
        name: "",
        type: "branch",
        address: "",
        phone: "",
        is_active: true,
        sort_order: 0,
    });
    const [errors, setErrors] = useState<Record<string, string | null>>({});

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const resetForm = () => {
        setForm({ code: "", name: "", type: "branch", address: "", phone: "", is_active: true, sort_order: 0 });
        setErrors({});
        setEditing(null);
        setShowForm(false);
    };

    const openEdit = (w) => {
        setEditing(w);
        setForm({
            code: w.code,
            name: w.name,
            type: w.type,
            address: w.address || "",
            phone: w.phone || "",
            is_active: w.is_active,
            sort_order: w.sort_order,
        });
        setErrors({});
        setShowForm(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setErrors({});

        if (editing) {
            router.put(route("settings.warehouses.update", editing.id), form, {
                onError: (err) => setErrors(err),
                onSuccess: () => resetForm(),
            });
        } else {
            router.post(route("settings.warehouses.store"), form, {
                onError: (err) => setErrors(err),
                onSuccess: () => resetForm(),
            });
        }
    };

    const handleDelete = () => {
        router.delete(route("settings.warehouses.destroy", confirming.id));
        setConfirming(null);
    };

    const typeLabel = (type) => {
        const labels = {
            main: t("settings.warehouse.types.main"),
            branch: t("settings.warehouse.types.branch"),
            warehouse: t("settings.warehouse.types.general"),
        };
        return labels[type] || type;
    };

    const typeColor = (type) => {
        const colors = {
            main: "bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400",
            branch: "bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400",
            warehouse: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
        };
        return colors[type] || colors.warehouse;
    };

    return (
        <>
            <Head title={t("settings.warehouse.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("settings.warehouse.title")}
                description={t("settings.warehouse.description")}
            />

            <div className="max-w-4xl space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {t("settings.warehouse.listTitleCount", { count: warehouses.length })}
                        </h3>
                        {canCreate && (
                            <Button
                                size="sm"
                                onClick={() => { resetForm(); setShowForm(true); }}
                            >
                                <IconPlus size={18} />{t("settings.warehouse.addWarehouse")}</Button>
                        )}
                    </div>

                    {warehouses.length > 0 ? (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {warehouses.map((w) => (
                                <div key={w.id} className={`p-4 flex items-center gap-4 ${!w.is_active ? "opacity-50" : ""}`}>
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                        <IconBuildingWarehouse size={22} className="text-slate-500" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-semibold text-slate-800 dark:text-white truncate">
                                                {w.name}
                                            </p>
                                            <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${typeColor(w.type)}`}>
                                                {typeLabel(w.type)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {w.code}
                                            {w.address ? ` • ${w.address}` : ""}
                                            {w.phone ? ` • ${w.phone}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {w.type !== "main" && (
                                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                                Sort: {w.sort_order}
                                            </span>
                                        )}
                                        {canUpdate && (
                                            <IconButton
                                                label={`Edit ${w.name}`}
                                                variant="ghost"
                                                onClick={() => openEdit(w)}
                                            >
                                                <IconPencil size={18} />
                                            </IconButton>
                                        )}
                                        {canDelete && w.type !== "main" && (
                                            <IconButton
                                                label={t("common.a11y.deleteName", { name: w.name })}
                                                variant="ghost"
                                                onClick={() => setConfirming(w)}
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
                            <IconBuildingWarehouse size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-slate-500 dark:text-slate-400">{t("settings.warehouse.empty")}</p>
                        </div>
                    )}
                </div>

                {showForm && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                        <h3 className="font-semibold text-slate-800 dark:text-white">
                            {editing ? t("settings.warehouse.editTitle") : t("settings.warehouse.createTitle")}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Field label={t("common.labels.code")} error={errors.code}>
                                    <Input
                                        placeholder={t("settings.warehouse.codePlaceholder")}
                                        value={form.code}
                                        onChange={(e) => setForm({ ...form, code: e.target.value })}
                                        disabled={!!editing}
                                    />
                                </Field>
                                <Field label={t("settings.warehouse.warehouseName")} error={errors.name}>
                                    <Input
                                        placeholder={t("settings.warehouse.namePlaceholder")}
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    />
                                </Field>
                                <Field label={t("common.labels.type")} error={errors.type}>
                                    <Select
                                        value={form.type}
                                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                                        className="h-11"
                                    >
                                        <option value="branch">{t("settings.warehouse.types.branch")}</option>
                                        <option value="warehouse">{t("settings.warehouse.types.general")}</option>
                                    </Select>
                                </Field>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Field label={t("customers.address")} error={errors.address}>
                                    <Textarea
                                        value={form.address}
                                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                                        className="h-20"
                                    />
                                </Field>
                                <div className="space-y-4">
                                    <Field label={t("customers.phone")} error={errors.phone}>
                                        <Input
                                            placeholder="021-12345678"
                                            value={form.phone}
                                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        />
                                    </Field>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Field label={t("common.labels.sortOrder")} error={errors.sort_order}>
                                            <Input
                                                type="number"
                                                value={form.sort_order}
                                                onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                                            />
                                        </Field>
                                        <div className="flex items-end pb-2">
                                            <Switch
                                                checked={form.is_active}
                                                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                                label={t("common.labels.active")}
                                            />
                                        </div>
                                    </div>
                                </div>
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
                    title={t("settings.warehouse.deleteTitle")}
                    description={t("settings.warehouse.deleteDescription", { name: confirming?.name })}
                />
            </div>
        </>
    );
}

Warehouses.layout = (page) => <DashboardLayout children={page} />;