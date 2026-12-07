import { useEffect, useState } from "react";
import { Head, useForm, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Textarea from "@/Components/UI/Textarea";
import PageHeader from "@/Components/UI/PageHeader";
import EmptyState from "@/Components/UI/EmptyState";
import { IconPencil, IconTrash, IconPlus } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useAuthorization } from "@/Utils/authorization";
import { useTranslation } from "react-i18next";

export default function SuppliersIndex({ suppliers = [] }) {
    const { flash } = usePage().props;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const [editing, setEditing] = useState(null);
    const [confirming, setConfirming] = useState(null);
    const canManageSuppliers = can("suppliers-access");
    const {
        data,
        setData,
        post,
        put,
        delete: destroy,
        processing,
        reset,
    } = useForm({
        name: "",
        phone: "",
        email: "",
        address: "",
    });

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const startEdit = (supplier) => {
        setEditing(supplier.id);
        setData({
            name: supplier.name || "",
            phone: supplier.phone || "",
            email: supplier.email || "",
            address: supplier.address || "",
        });
    };

    const cancel = () => {
        setEditing(null);
        reset();
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            put(route("suppliers.update", editing), {
                onSuccess: () => cancel(),
            });
        } else {
            post(route("suppliers.store"), {
                onSuccess: () => reset(),
            });
        }
    };

    const remove = () => {
        destroy(route("suppliers.destroy", confirming.id));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("suppliers.title")} />
            <div className="space-y-6">
                <PageHeader
                    title={t("suppliers.title")}
                    description={t("suppliers.description")}
                    actions={
                        canManageSuppliers && (
                            <Button onClick={cancel}>
                                <IconPlus size={16} />{t("suppliers.add")}</Button>
                        )
                    }
                />

                {canManageSuppliers && (
                    <form
                        onSubmit={submit}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
                    >
                        <Field label={t("common.labels.name")} className="md:col-span-1">
                            <Input
                                value={data.name}
                                onChange={(e) =>
                                    setData("name", e.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field label={t("customers.phone")}>
                            <Input
                                value={data.phone}
                                onChange={(e) =>
                                    setData("phone", e.target.value)
                                }
                            />
                        </Field>
                        <Field label={t("common.labels.email")}>
                            <Input
                                type="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData("email", e.target.value)
                                }
                            />
                        </Field>
                        <Field label={t("customers.address")} className="md:col-span-1">
                            <Textarea
                                rows={1}
                                value={data.address}
                                onChange={(e) =>
                                    setData("address", e.target.value)
                                }
                            />
                        </Field>
                        <div className="md:col-span-4 flex gap-2">
                            <Button type="submit" disabled={processing}>
                                {editing ? "Update" : t("common.buttons.save")}
                            </Button>
                            {editing && (
                                <Button variant="secondary" onClick={cancel}>
                                    {t("common.buttons.cancel")}
                                </Button>
                            )}
                        </div>
                    </form>
                )}

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                    {suppliers.length ? (
                        suppliers.map((sup) => (
                            <div
                                key={sup.id}
                                className="p-4 flex items-center justify-between"
                            >
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                        {sup.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {sup.phone || "-"} • {sup.email || "-"}
                                    </p>
                                    {sup.address && (
                                        <p className="text-xs text-slate-500">
                                            {sup.address}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {canManageSuppliers && (
                                        <>
                                            <IconButton
                                                label={`Edit ${sup.name}`}
                                                variant="ghost"
                                                onClick={() => startEdit(sup)}
                                            >
                                                <IconPencil size={16} />
                                            </IconButton>
                                            <IconButton
                                                label={t("common.a11y.deleteName", { name: sup.name })}
                                                variant="ghost"
                                                onClick={() =>
                                                    setConfirming(sup)
                                                }
                                                className="text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/30"
                                            >
                                                <IconTrash size={16} />
                                            </IconButton>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <EmptyState
                            title={t("suppliers.empty")}
                            description={t("suppliers.empty")}
                        />
                    )}
                </div>

                <ConfirmDialog
                    open={Boolean(confirming)}
                    onClose={() => setConfirming(null)}
                    onConfirm={remove}
                    title={t("suppliers.deleteTitle")}
                    description={t("suppliers.deleteDescription", { name: confirming?.name })}
                />
            </div>
        </>
    );
}

SuppliersIndex.layout = (page) => <DashboardLayout children={page} />;