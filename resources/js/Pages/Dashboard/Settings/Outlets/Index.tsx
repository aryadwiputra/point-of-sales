import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Switch from "@/Components/UI/Switch";
import Textarea from "@/Components/UI/Textarea";
import { useAuthorization } from "@/Utils/authorization";
import { IconBuildingStore, IconBuildingWarehouse, IconCheck, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";

const emptyForm = { name: "", code: "", address: "", phone: "", email: "", is_active: true, is_sales_enabled: true, warehouse_name: "", warehouse_code: "" };

export default function Outlets({ outlets = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState<Record<string, string | null>>({});
    const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const submit = (event) => {
        event.preventDefault();
        const action = editing
            ? router.put(route("settings.outlets.update", editing.id), form, {
                onError: setErrors,
                onSuccess: () => { setShowForm(false); setEditing(null); setForm(emptyForm); },
            })
            : router.post(route("settings.outlets.store"), form, {
            onError: setErrors,
            onSuccess: () => { setShowForm(false); setForm(emptyForm); },
        });
        return action;
    };

    const openEdit = (outlet) => {
        setEditing(outlet);
        setForm({ name: outlet.name, code: outlet.code, address: outlet.address || "", phone: outlet.phone || "", email: outlet.email || "", is_active: outlet.is_active, is_sales_enabled: outlet.is_sales_enabled, warehouse_name: "", warehouse_code: "" });
        setErrors({});
        setShowForm(true);
    };

    const handleDelete = () => {
        router.delete(route("settings.outlets.destroy", confirming.id));
        setConfirming(null);
    };

    return (
        <DashboardLayout>
            <Head title={t("settings.outlets.title")} />
            <PageHeader
                className="mb-6"
                title={t("settings.outlets.title")}
                description={t("settings.outlets.description")}
                actions={
                    can("outlets-create") && (
                        <Button size="sm" onClick={() => { setEditing(null); setForm(emptyForm); setErrors({}); setShowForm(true); }}>
                            <IconPlus size={18} />{t("settings.outlets.addOutlet")}</Button>
                    )
                }
            />
            <div className="max-w-4xl space-y-6">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    {outlets.length ? outlets.map((outlet) => (
                        <div key={outlet.id} className={`flex items-center gap-4 border-b border-slate-200 p-4 last:border-b-0 dark:border-slate-800 ${!outlet.is_active ? "opacity-60" : ""}`}>
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 dark:bg-primary-950/40">
                                <IconBuildingStore size={22} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="font-semibold text-slate-800 dark:text-white">{outlet.name}</h2>
                                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{outlet.code}</span>
                                    <span className={`rounded-lg px-2 py-0.5 text-xs ${outlet.is_active ? "bg-success-50 text-success-600" : "bg-slate-100 text-slate-500"}`}>{outlet.is_active ? "Aktif" : "Nonaktif"}</span>
                                    <span className="rounded-lg bg-primary-50 px-2 py-0.5 text-xs text-primary-600 dark:bg-primary-950/30 dark:text-primary-400">{outlet.is_sales_enabled
                                        ? t("settings.outlets.salesActive")
                                        : t("settings.outlets.centralWarehouse")}</span>
                                </div>
                                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                                    <IconBuildingWarehouse size={15} />
                                    {outlet.warehouses?.[0]?.name || t("settings.warehouse.empty")}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                {outlet.is_active && <IconCheck size={20} className="text-success-500" />}
                                {can("outlets-update") && (
                                    <IconButton label={`Edit ${outlet.name}`} variant="ghost" size="sm" onClick={() => openEdit(outlet)}>
                                        <IconPencil size={17} />
                                    </IconButton>
                                )}
                                {can("outlets-delete") && outlet.code !== "PUSAT" && (
                                    <IconButton label={t("common.a11y.deleteName", { name: outlet.name })} variant="ghost" size="sm" onClick={() => setConfirming(outlet)} className="text-danger-500 hover:bg-danger-50">
                                        <IconTrash size={17} />
                                    </IconButton>
                                )}
                            </div>
                        </div>
                    )) : <p className="p-8 text-center text-sm text-slate-500">{t("settings.outlets.empty")}</p>}
                </div>
                {showForm && (
                    <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="font-semibold text-slate-800 dark:text-white">{editing ? "Edit Outlet" : t("settings.outlets.createTitle")}</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label={t("settings.outlets.outletName")} error={errors.name}>
                                <Input value={form.name} onChange={(event) => update("name", event.target.value)} autoFocus />
                            </Field>
                            <Field label={t("settings.outlets.outletCode")} error={errors.code}>
                                <Input placeholder={t("settings.outlets.codePlaceholder")} value={form.code} onChange={(event) => update("code", event.target.value.toUpperCase())} />
                            </Field>
                            <Field label={t("customers.phone")} error={errors.phone}>
                                <Input value={form.phone} onChange={(event) => update("phone", event.target.value)} />
                            </Field>
                            <Field label={t("common.labels.email")} error={errors.email}>
                                <Input type="email" value={form.email} onChange={(event) => update("email", event.target.value)} />
                            </Field>
                        </div>
                        <Field label={t("customers.address")}>
                            <Textarea value={form.address} onChange={(event) => update("address", event.target.value)} className="h-20" />
                        </Field>
                        <Switch checked={form.is_active} onChange={(event) => update("is_active", event.target.checked)} label={t("settings.outlets.outletActive")} />
                        <Switch checked={form.is_sales_enabled} disabled={form.code === "PUSAT"} onChange={(event) => update("is_sales_enabled", event.target.checked)} label={t("settings.outlets.servesSales")} />
                        {!editing && (
                            <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
                                <Field label={t("settings.warehouse.warehouseName")} error={errors.warehouse_name}>
                                    <Input value={form.warehouse_name} onChange={(event) => update("warehouse_name", event.target.value)} />
                                </Field>
                                <Field label={t("settings.warehouse.warehouseCode")} error={errors.warehouse_code}>
                                    <Input placeholder={t("settings.outlets.warehouseCodePlaceholder")} value={form.warehouse_code} onChange={(event) => update("warehouse_code", event.target.value.toUpperCase())} />
                                </Field>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button variant="ghost" onClick={() => { setShowForm(false); setEditing(null); }}>{t("common.buttons.cancel")}</Button>
                            <Button type="submit">{editing ? t("common.buttons.saveChanges") : "Buat Outlet"}</Button>
                        </div>
                    </form>
                )}

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t("settings.outlets.deleteTitle")}
                    description={t("settings.outlets.deleteConfirm")}
                />
            </div>
        </DashboardLayout>
    );
}