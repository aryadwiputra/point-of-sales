import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Head, router, usePage } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import PageHeader from "@/Components/UI/PageHeader";
import Select from "@/Components/UI/Select";
import Switch from "@/Components/UI/Switch";
import Textarea from "@/Components/UI/Textarea";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconBuildingStore,
    IconBuildingWarehouse,
    IconCheck,
    IconPencil,
    IconPlus,
    IconTrash,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

const emptyOutletForm = {
    name: "",
    code: "",
    address: "",
    phone: "",
    email: "",
    is_active: true,
    is_sales_enabled: true,
    warehouse_name: "",
    warehouse_code: "",
};

const emptyWarehouseForm = {
    code: "",
    name: "",
    type: "branch",
    address: "",
    phone: "",
    is_active: true,
    sort_order: 0,
};

export default function Outlets({ outlets = [] }) {
    const { t } = useTranslation();
    const { flash } = usePage().props;
    const { can } = useAuthorization();

    const canCreateOutlet = can("outlets-create");
    const canUpdateOutlet = can("outlets-update");
    const canDeleteOutlet = can("outlets-delete");
    const canCreateWarehouse = can("warehouses-create");
    const canUpdateWarehouse = can("warehouses-update");
    const canDeleteWarehouse = can("warehouses-delete");

    const [showOutletForm, setShowOutletForm] = useState(false);
    const [editingOutlet, setEditingOutlet] = useState(null);
    const [outletForm, setOutletForm] = useState(emptyOutletForm);
    const [outletErrors, setOutletErrors] = useState<Record<string, string | null>>({});

    const [showWarehouseForm, setShowWarehouseForm] = useState(false);
    const [editingWarehouse, setEditingWarehouse] = useState(null);
    const [warehouseOutlet, setWarehouseOutlet] = useState(null);
    const [warehouseForm, setWarehouseForm] = useState(emptyWarehouseForm);
    const [warehouseErrors, setWarehouseErrors] = useState<Record<string, string | null>>({});

    const [confirmingOutlet, setConfirmingOutlet] = useState(null);
    const [confirmingWarehouse, setConfirmingWarehouse] = useState(null);

    const updateOutletField = (key, value) =>
        setOutletForm((current) => ({ ...current, [key]: value }));

    const updateWarehouseField = (key, value) =>
        setWarehouseForm((current) => ({ ...current, [key]: value }));

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash]);

    const openOutletCreate = () => {
        setShowWarehouseForm(false);
        setEditingOutlet(null);
        setOutletForm(emptyOutletForm);
        setOutletErrors({});
        setShowOutletForm(true);
    };

    const openOutletEdit = (outlet) => {
        setShowWarehouseForm(false);
        setEditingOutlet(outlet);
        setOutletForm({
            name: outlet.name,
            code: outlet.code,
            address: outlet.address || "",
            phone: outlet.phone || "",
            email: outlet.email || "",
            is_active: outlet.is_active,
            is_sales_enabled: outlet.is_sales_enabled,
            warehouse_name: "",
            warehouse_code: "",
        });
        setOutletErrors({});
        setShowOutletForm(true);
    };

    const submitOutlet = (event) => {
        event.preventDefault();

        const options = {
            onError: setOutletErrors,
            onSuccess: () => {
                setShowOutletForm(false);
                setEditingOutlet(null);
                setOutletForm(emptyOutletForm);
            },
        };

        if (editingOutlet) {
            router.put(route("settings.outlets.update", editingOutlet.id), outletForm, options);
        } else {
            router.post(route("settings.outlets.store"), outletForm, options);
        }
    };

    const openWarehouseCreate = (outlet) => {
        setShowOutletForm(false);
        setEditingWarehouse(null);
        setWarehouseOutlet(outlet);
        setWarehouseForm({
            ...emptyWarehouseForm,
            type: outlet.is_sales_enabled ? "branch" : "warehouse",
        });
        setWarehouseErrors({});
        setShowWarehouseForm(true);
    };

    const openWarehouseEdit = (outlet, warehouse) => {
        setShowOutletForm(false);
        setEditingWarehouse(warehouse);
        setWarehouseOutlet(outlet);
        setWarehouseForm({
            code: warehouse.code,
            name: warehouse.name,
            type: warehouse.type,
            address: warehouse.address || "",
            phone: warehouse.phone || "",
            is_active: warehouse.is_active,
            sort_order: warehouse.sort_order ?? 0,
        });
        setWarehouseErrors({});
        setShowWarehouseForm(true);
    };

    const submitWarehouse = (event) => {
        event.preventDefault();

        const options = {
            onError: setWarehouseErrors,
            onSuccess: () => {
                setShowWarehouseForm(false);
                setEditingWarehouse(null);
                setWarehouseOutlet(null);
                setWarehouseForm(emptyWarehouseForm);
            },
        };

        if (editingWarehouse) {
            router.put(route("settings.warehouses.update", editingWarehouse.id), warehouseForm, options);
        } else {
            router.post(
                route("settings.warehouses.store"),
                { ...warehouseForm, outlet_id: warehouseOutlet?.id },
                options,
            );
        }
    };

    const deleteOutlet = () => {
        if (!confirmingOutlet) return;
        router.delete(route("settings.outlets.destroy", confirmingOutlet.id));
        setConfirmingOutlet(null);
    };

    const deleteWarehouse = () => {
        if (!confirmingWarehouse) return;
        router.delete(route("settings.warehouses.destroy", confirmingWarehouse.id));
        setConfirmingWarehouse(null);
    };

    const warehouseTypeLabel = (type) => {
        const labels = {
            main: t("settings.warehouse.types.main"),
            branch: t("settings.warehouse.types.branch"),
            warehouse: t("settings.warehouse.types.warehouse"),
        };

        return labels[type] || type;
    };

    const warehouseTypeColor = (type) => {
        const colors = {
            main: "bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400",
            branch: "bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400",
            warehouse: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
        };

        return colors[type] || colors.warehouse;
    };

    return (
        <DashboardLayout>
            <Head title={t("settings.outlets.title")} />
            <PageHeader
                className="mb-6"
                title={t("settings.outlets.title")}
                description={t("settings.outlets.description")}
                actions={
                    canCreateOutlet && (
                        <Button size="sm" onClick={openOutletCreate}>
                            <IconPlus size={18} />
                            {t("settings.outlets.addOutlet")}
                        </Button>
                    )
                }
            />

            <div className="max-w-5xl space-y-4">
                {outlets.length ? (
                    outlets.map((outlet) => (
                        <div
                            key={outlet.id}
                            className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div
                                className={`flex items-center gap-4 p-4 ${!outlet.is_active ? "opacity-60" : ""}`}
                            >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 dark:bg-primary-950/40">
                                    <IconBuildingStore size={22} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="font-semibold text-slate-800 dark:text-white">
                                            {outlet.name}
                                        </h2>
                                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {outlet.code}
                                        </span>
                                        <span
                                            className={`rounded-lg px-2 py-0.5 text-xs ${outlet.is_active ? "bg-success-50 text-success-600" : "bg-slate-100 text-slate-500"}`}
                                        >
                                            {outlet.is_active
                                                ? t("common.labels.active")
                                                : t("common.labels.inactive")}
                                        </span>
                                        <span className="rounded-lg bg-primary-50 px-2 py-0.5 text-xs text-primary-600 dark:bg-primary-950/30 dark:text-primary-400">
                                            {outlet.is_sales_enabled
                                                ? t("settings.outlets.salesActive")
                                                : t("settings.outlets.centralWarehouse")}
                                        </span>
                                    </div>
                                    {outlet.address || outlet.phone ? (
                                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                            {[outlet.address, outlet.phone].filter(Boolean).join(" • ")}
                                        </p>
                                    ) : null}
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    {outlet.is_active && <IconCheck size={20} className="text-success-500" />}
                                    {canUpdateOutlet && (
                                        <IconButton
                                            label={`${t("common.buttons.edit")} ${outlet.name}`}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => openOutletEdit(outlet)}
                                        >
                                            <IconPencil size={17} />
                                        </IconButton>
                                    )}
                                    {canDeleteOutlet && outlet.code !== "PUSAT" && (
                                        <IconButton
                                            label={t("common.a11y.deleteName", { name: outlet.name })}
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setConfirmingOutlet(outlet)}
                                            className="text-danger-500 hover:bg-danger-50"
                                        >
                                            <IconTrash size={17} />
                                        </IconButton>
                                    )}
                                </div>
                            </div>

                            <div className="border-t border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/20">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        {t("settings.warehouse.title")}
                                    </h3>
                                    {canCreateWarehouse && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => openWarehouseCreate(outlet)}
                                        >
                                            <IconPlus size={16} />
                                            {t("settings.warehouse.addWarehouse")}
                                        </Button>
                                    )}
                                </div>

                                {outlet.warehouses?.length ? (
                                    <div className="space-y-2">
                                        {outlet.warehouses.map((warehouse) => (
                                            <div
                                                key={warehouse.id}
                                                className={`flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 ${!warehouse.is_active ? "opacity-60" : ""}`}
                                            >
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                                                    <IconBuildingWarehouse
                                                        size={18}
                                                        className="text-slate-500"
                                                    />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="truncate font-medium text-slate-800 dark:text-white">
                                                            {warehouse.name}
                                                        </p>
                                                        <span
                                                            className={`rounded-lg px-2 py-0.5 text-xs font-medium ${warehouseTypeColor(warehouse.type)}`}
                                                        >
                                                            {warehouseTypeLabel(warehouse.type)}
                                                        </span>
                                                        {!warehouse.is_active && (
                                                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                                {t("common.labels.inactive")}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {warehouse.code}
                                                        {warehouse.address ? ` • ${warehouse.address}` : ""}
                                                        {warehouse.phone ? ` • ${warehouse.phone}` : ""}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    {canUpdateWarehouse && (
                                                        <IconButton
                                                            label={`${t("common.buttons.edit")} ${warehouse.name}`}
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                openWarehouseEdit(outlet, warehouse)
                                                            }
                                                        >
                                                            <IconPencil size={16} />
                                                        </IconButton>
                                                    )}
                                                    {canDeleteWarehouse &&
                                                        warehouse.type !== "main" && (
                                                            <IconButton
                                                                label={t("common.a11y.deleteName", {
                                                                    name: warehouse.name,
                                                                })}
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setConfirmingWarehouse(warehouse)
                                                                }
                                                                className="text-danger-500 hover:bg-danger-50"
                                                            >
                                                                <IconTrash size={16} />
                                                            </IconButton>
                                                        )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t("settings.outlets.noWarehouses")}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                        {t("settings.outlets.empty")}
                    </p>
                )}

                {showOutletForm && (
                    <form
                        onSubmit={submitOutlet}
                        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <h2 className="font-semibold text-slate-800 dark:text-white">
                            {editingOutlet
                                ? t("settings.outlets.editTitle")
                                : t("settings.outlets.createTitle")}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t("settings.outlets.outletHint")}
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label={t("settings.outlets.outletName")} error={outletErrors.name}>
                                <Input
                                    value={outletForm.name}
                                    onChange={(event) => updateOutletField("name", event.target.value)}
                                    autoFocus
                                />
                            </Field>
                            <Field label={t("settings.outlets.outletCode")} error={outletErrors.code}>
                                <Input
                                    placeholder={t("settings.outlets.codePlaceholder")}
                                    value={outletForm.code}
                                    onChange={(event) =>
                                        updateOutletField("code", event.target.value.toUpperCase())
                                    }
                                />
                            </Field>
                            <Field label={t("customers.phone")} error={outletErrors.phone}>
                                <Input
                                    value={outletForm.phone}
                                    onChange={(event) => updateOutletField("phone", event.target.value)}
                                />
                            </Field>
                            <Field label={t("common.labels.email")} error={outletErrors.email}>
                                <Input
                                    type="email"
                                    value={outletForm.email}
                                    onChange={(event) => updateOutletField("email", event.target.value)}
                                />
                            </Field>
                        </div>
                        <Field label={t("customers.address")}>
                            <Textarea
                                value={outletForm.address}
                                onChange={(event) => updateOutletField("address", event.target.value)}
                                className="h-20"
                            />
                        </Field>
                        <Switch
                            checked={outletForm.is_active}
                            onChange={(event) => updateOutletField("is_active", event.target.checked)}
                            label={t("settings.outlets.outletActive")}
                        />
                        <Switch
                            checked={outletForm.is_sales_enabled}
                            disabled={outletForm.code === "PUSAT"}
                            onChange={(event) =>
                                updateOutletField("is_sales_enabled", event.target.checked)
                            }
                            label={t("settings.outlets.servesSales")}
                        />
                        {!editingOutlet && (
                            <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
                                    {t("settings.outlets.primaryWarehouse")}
                                </h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label={t("settings.warehouse.warehouseName")}
                                        error={outletErrors.warehouse_name}
                                    >
                                        <Input
                                            value={outletForm.warehouse_name}
                                            onChange={(event) =>
                                                updateOutletField("warehouse_name", event.target.value)
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label={t("settings.warehouse.warehouseCode")}
                                        error={outletErrors.warehouse_code}
                                    >
                                        <Input
                                            placeholder={t("settings.outlets.warehouseCodePlaceholder")}
                                            value={outletForm.warehouse_code}
                                            onChange={(event) =>
                                                updateOutletField(
                                                    "warehouse_code",
                                                    event.target.value.toUpperCase(),
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    setShowOutletForm(false);
                                    setEditingOutlet(null);
                                }}
                            >
                                {t("common.buttons.cancel")}
                            </Button>
                            <Button type="submit">
                                {editingOutlet
                                    ? t("common.buttons.saveChanges")
                                    : t("common.buttons.save")}
                            </Button>
                        </div>
                    </form>
                )}

                {showWarehouseForm && (
                    <form
                        onSubmit={submitWarehouse}
                        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <h2 className="font-semibold text-slate-800 dark:text-white">
                            {editingWarehouse
                                ? t("settings.warehouse.editTitle")
                                : t("settings.warehouse.createTitle")}
                        </h2>
                        {warehouseOutlet && (
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t("settings.outlets.warehouseContext", {
                                    name: warehouseOutlet.name,
                                })}
                            </p>
                        )}
                        <div className="grid gap-4 md:grid-cols-3">
                            <Field label={t("settings.warehouse.warehouseCode")} error={warehouseErrors.code}>
                                <Input
                                    placeholder={t("settings.warehouse.codePlaceholder")}
                                    value={warehouseForm.code}
                                    onChange={(event) =>
                                        updateWarehouseField("code", event.target.value.toUpperCase())
                                    }
                                    disabled={Boolean(editingWarehouse)}
                                />
                            </Field>
                            <Field label={t("settings.warehouse.warehouseName")} error={warehouseErrors.name}>
                                <Input
                                    placeholder={t("settings.warehouse.namePlaceholder")}
                                    value={warehouseForm.name}
                                    onChange={(event) =>
                                        updateWarehouseField("name", event.target.value)
                                    }
                                />
                            </Field>
                            <Field label={t("common.labels.type")} error={warehouseErrors.type}>
                                <Select
                                    value={warehouseForm.type}
                                    onChange={(event) => updateWarehouseField("type", event.target.value)}
                                    disabled={editingWarehouse?.type === "main"}
                                    className="h-11"
                                >
                                    {editingWarehouse?.type === "main" && (
                                        <option value="main">
                                            {t("settings.warehouse.types.main")}
                                        </option>
                                    )}
                                    <option value="branch">
                                        {t("settings.warehouse.types.branch")}
                                    </option>
                                    <option value="warehouse">
                                        {t("settings.warehouse.types.warehouse")}
                                    </option>
                                </Select>
                            </Field>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label={t("customers.address")} error={warehouseErrors.address}>
                                <Textarea
                                    value={warehouseForm.address}
                                    onChange={(event) =>
                                        updateWarehouseField("address", event.target.value)
                                    }
                                    className="h-20"
                                />
                            </Field>
                            <div className="space-y-4">
                                <Field label={t("customers.phone")} error={warehouseErrors.phone}>
                                    <Input
                                        placeholder="021-12345678"
                                        value={warehouseForm.phone}
                                        onChange={(event) =>
                                            updateWarehouseField("phone", event.target.value)
                                        }
                                    />
                                </Field>
                                <div className="grid grid-cols-2 gap-4">
                                    <Field
                                        label={t("common.labels.sortOrder")}
                                        error={warehouseErrors.sort_order}
                                    >
                                        <Input
                                            type="number"
                                            value={warehouseForm.sort_order}
                                            onChange={(event) =>
                                                updateWarehouseField(
                                                    "sort_order",
                                                    parseInt(event.target.value) || 0,
                                                )
                                            }
                                        />
                                    </Field>
                                    <div className="flex items-end pb-2">
                                        <Switch
                                            checked={warehouseForm.is_active}
                                            onChange={(event) =>
                                                updateWarehouseField(
                                                    "is_active",
                                                    event.target.checked,
                                                )
                                            }
                                            label={t("common.labels.active")}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="ghost"
                                onClick={() => {
                                    setShowWarehouseForm(false);
                                    setEditingWarehouse(null);
                                    setWarehouseOutlet(null);
                                }}
                            >
                                {t("common.buttons.cancel")}
                            </Button>
                            <Button type="submit">
                                {editingWarehouse
                                    ? t("common.buttons.saveChanges")
                                    : t("common.buttons.save")}
                            </Button>
                        </div>
                    </form>
                )}

                <ConfirmDialog
                    open={Boolean(confirmingOutlet)}
                    onClose={() => setConfirmingOutlet(null)}
                    onConfirm={deleteOutlet}
                    title={t("settings.outlets.deleteTitle")}
                    description={t("settings.outlets.deleteConfirm")}
                />

                <ConfirmDialog
                    open={Boolean(confirmingWarehouse)}
                    onClose={() => setConfirmingWarehouse(null)}
                    onConfirm={deleteWarehouse}
                    title={t("settings.warehouse.deleteTitle")}
                    description={t("settings.warehouse.deleteDescription", {
                        name: confirmingWarehouse?.name,
                    })}
                />
            </div>
        </DashboardLayout>
    );
}
