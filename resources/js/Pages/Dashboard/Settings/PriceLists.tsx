import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, Link, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Select from "@/Components/UI/Select";
import Textarea from "@/Components/UI/Textarea";
import { IconPlus, IconPencil, IconTrash, IconEye } from "@tabler/icons-react";
import toast from "react-hot-toast";

export default function PriceLists({ priceLists }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const [form, setForm] = useState({ name: "", slug: "", customer_scope: "all", notes: "", priority: 0 });

    if (flash?.success) toast.success(flash.success);

    const resetForm = () => {
        setForm({ name: "", slug: "", customer_scope: "all", notes: "", priority: 0 });
        setEditing(null);
        setShowForm(false);
    };

    const openEdit = (pl) => {
        setEditing(pl);
        setForm({ name: pl.name, slug: pl.slug, customer_scope: pl.customer_scope, notes: pl.notes || "", priority: pl.priority });
        setShowForm(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editing) {
            router.put(route("price-lists.update", editing.id), form, { onSuccess: () => resetForm() });
        } else {
            router.post(route("price-lists.store"), form, { onSuccess: () => resetForm() });
        }
    };

    const handleDelete = () => {
        router.delete(route("price-lists.destroy", confirming.id));
        setConfirming(null);
    };

    const scopeLabel = {
        all: t("common.labels.all"),
        walk_in: t("priceLists.walkIn"),
        registered: t("priceLists.registered"),
        member: t("common.labels.member"),
        segment: t("priceLists.segment"),
    };

    return (
        <>
            <Head title={t("priceLists.pageTitle")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("priceLists.pageTitle")}
                    description={t("priceLists.subtitle")}
                    actions={
                        <Button onClick={() => { resetForm(); setShowForm(true); }}>
                            <IconPlus size={18} />{t("common.labels.new")}</Button>
                    }
                />

                {showForm && (
                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                        <h3 className="font-semibold mb-4">{editing ? "Edit Price List" : t("priceLists.newTitle")}</h3>
                        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
                            <div className="grid grid-cols-2 gap-4">
                                <Field label={t("common.labels.name")} required>
                                    <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="h-11" required />
                                </Field>
                                <Field label={t("common.labels.slug")} required>
                                    <Input value={form.slug} onChange={e => setForm({...form, slug: e.target.value})} className="h-11" required disabled={!!editing} />
                                </Field>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <Field label={t("priceLists.group")}>
                                    <Select value={form.customer_scope} onChange={e => setForm({...form, customer_scope: e.target.value})} className="h-11">
                                        <option value="all">{t("priceLists.allCustomers")}</option>
                                        <option value="walk_in">{t("priceLists.walkIn")}</option>
                                        <option value="registered">{t("priceLists.registered")}</option>
                                        <option value="member">{t("common.labels.member")}</option>
                                    </Select>
                                </Field>
                                <Field label={t("priceLists.priority")}>
                                    <Input type="number" value={form.priority} onChange={e => setForm({...form, priority: parseInt(e.target.value) || 0})} className="h-11" />
                                </Field>
                            </div>
                            <Field label={t("common.labels.note")}>
                                <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} />
                            </Field>
                            <div className="flex gap-3">
                                <Button type="submit">{editing ? "Update" : t("common.buttons.save")}</Button>
                                <Button variant="secondary" onClick={resetForm}>{t("common.buttons.cancel")}</Button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {priceLists.length > 0 ? (
                        <div className="divide-y">
                            {priceLists.map(pl => (
                                <div key={pl.id} className="p-4 flex items-center gap-4">
                                    <div className="flex-1">
                                        <p className="font-semibold">{pl.name} <span className="text-xs text-slate-400">({pl.slug})</span></p>
                                        <p className="text-sm text-slate-500">{scopeLabel[pl.customer_scope] || pl.customer_scope} • {pl.items_count} produk • Prioritas {pl.priority}</p>
                                    </div>
                                    <Link
                                        href={route("price-lists.show", pl.id)}
                                        aria-label={t("common.a11y.viewName", { name: pl.name })}
                                        className={buttonStyles({ variant: "ghost", size: "sm", iconOnly: true })}
                                    >
                                        <IconEye size={18} />
                                    </Link>
                                    <IconButton
                                        label={`Edit ${pl.name}`}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => openEdit(pl)}
                                    >
                                        <IconPencil size={18} />
                                    </IconButton>
                                    <IconButton
                                        label={t("common.a11y.deleteName", { name: pl.name })}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setConfirming(pl)}
                                        className="text-danger-500 hover:bg-danger-50"
                                    >
                                        <IconTrash size={18} />
                                    </IconButton>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-slate-400">{t("priceLists.empty")}</div>
                    )}
                </div>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={handleDelete}
                    title={t("priceLists.deleteTitle")}
                    description={t("priceLists.deleteDescription", { name: confirming?.name })}
                />
            </div>
        </>
    );
}

PriceLists.layout = (page) => <DashboardLayout children={page} />;