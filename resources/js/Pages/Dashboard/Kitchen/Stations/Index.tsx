import { useEffect, useMemo, useState } from "react";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import type { NamedEntity, UserEntity, ProductEntity } from "@/Types";
import toast from "react-hot-toast";
import {
    IconAlertTriangle,
    IconDeviceFloppy,
    IconPencil,
    IconPlus,
    IconSearch,
    IconToolsKitchen2,
    IconTrash,
} from "@tabler/icons-react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Button, { IconButton } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Modal from "@/Components/UI/Modal";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Select from "@/Components/UI/Select";
import Table from "@/Components/UI/Table";
import { useTranslation } from "react-i18next";

function Checklist({ items, selected, onToggle, emptyLabel }) {
    if (items.length === 0) {
        return <p className="text-sm text-slate-500 dark:text-slate-400">{emptyLabel}</p>;
    }

    return (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            {items.map((item) => (
                <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                    <Checkbox
                        checked={selected.includes(item.id)}
                        onChange={() => onToggle(item.id)}
                    />
                    <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </label>
            ))}
        </div>
    );
}

const emptyForm = (outletId) => ({
    outlet_id: outletId ?? "",
    name: "",
    sort_order: 0,
    is_active: true,
    category_ids: [],
    user_ids: [],
    product_ids: [],
});

export default function Index({
    outlets = [],
    stations = [],
    categories = [],
    users = [],
    products = [],
    unmappedCategories = [],
    kitchenEnabled = true,
    filters = {},
}: {
    outlets?: { id: number; code: string; name: string }[];
    stations?: (NamedEntity & { outlet_id?: number; sort_order?: number; is_active?: boolean; category_ids?: number[]; user_ids?: number[]; product_ids?: number[] })[];
    categories?: NamedEntity[];
    users?: UserEntity[];
    products?: ProductEntity[];
    unmappedCategories?: NamedEntity[];
    kitchenEnabled?: boolean;
    filters?: { outlet_id?: number };
}) {
    const { flash } = usePage().props;
    const { t } = useTranslation();
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [confirmingStation, setConfirmingStation] = useState(null);
    const [productSearch, setProductSearch] = useState("");
    const defaultOutletId = filters?.outlet_id ?? outlets[0]?.id ?? null;

    const form = useForm(emptyForm(defaultOutletId));

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    const categoryItems = useMemo(
        () => categories.map((category) => ({ id: category.id, label: category.name })),
        [categories],
    );

    const userItems = useMemo(
        () => users.map((user) => ({ id: user.id, label: `${user.name} (${user.email})` })),
        [users],
    );

    const productItems = useMemo(() => {
        const needle = productSearch.trim().toLowerCase();

        return products
            .filter((product) => !needle || product.title.toLowerCase().includes(needle))
            .slice(0, 100)
            .map((product) => ({ id: product.id, label: product.title }));
    }, [productSearch, products]);

    const openCreate = () => {
        setEditing(null);
        form.setData(emptyForm(defaultOutletId));
        form.clearErrors();
        setProductSearch("");
        setModalOpen(true);
    };

    const openEdit = (station) => {
        setEditing(station);
        form.setData({
            outlet_id: station.outlet_id ?? "",
            name: station.name,
            sort_order: station.sort_order ?? 0,
            is_active: Boolean(station.is_active),
            category_ids: station.category_ids ?? [],
            user_ids: station.user_ids ?? [],
            product_ids: station.product_ids ?? [],
        });
        form.clearErrors();
        setProductSearch("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }

        setModalOpen(false);
        setEditing(null);
        form.clearErrors();
    };

    const toggleArray = (field, id) => {
        const current = form.data[field] ?? [];
        form.setData(
            field,
            current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
        );
    };

    const submit = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditing(null);
            },
        };

        if (editing) {
            form.patch(route("kitchen.stations.update", editing.id), options);
            return;
        }

        form.post(route("kitchen.stations.store"), options);
    };

    const destroy = () => {
        if (!confirmingStation) {
            return;
        }

        router.delete(route("kitchen.stations.destroy", confirmingStation.id), {
            preserveScroll: true,
            onFinish: () => setConfirmingStation(null),
        });
    };

    const changeOutlet = (event) => {
        router.get(
            route("kitchen.stations.index"),
            event.target.value ? { outlet_id: event.target.value } : {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const toggleKitchen = () => {
        router.post(
            route("kitchen.settings"),
            { enabled: !kitchenEnabled },
            { preserveScroll: true },
        );
    };

    return (
        <DashboardLayout>
            <Head title={t("kitchen.stationsTitle")} />

            <div className="space-y-5">
                <PageHeader
                    title={t("kitchen.stationsTitle")}
                    description={t("kitchen.stationsSubtitle")}
                    actions={
                        <>
                            <Button
                                variant="secondary"
                                onClick={toggleKitchen}
                                className={`font-semibold ${
                                    kitchenEnabled
                                        ? "border-success-300 bg-success-50 text-success-800 dark:border-success-800 dark:bg-success-950/40 dark:text-success-300"
                                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                            >
                                {t("kitchen.display", {
                                    status: kitchenEnabled
                                        ? t("common.labels.active")
                                        : t("common.labels.inactive"),
                                })}
                            </Button>
                            <Button onClick={openCreate}>
                                <IconPlus size={16} strokeWidth={2} />{t("kitchen.addStation")}</Button>
                        </>
                    }
                />

                <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <Field label={t("kitchen.outlet")} className="w-64">
                        <Select
                            value={defaultOutletId ?? ""}
                            onChange={changeOutlet}
                            fullWidth={false}
                            className="block w-64"
                        >
                            <option value="">{t("kitchen.legacyNoOutlet")}</option>
                            {outlets.map((outlet) => (
                                <option key={outlet.id} value={outlet.id}>
                                    {outlet.name} ({outlet.code})
                                </option>
                            ))}
                        </Select>
                    </Field>
                </div>

                {unmappedCategories.length > 0 ? (
                    <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 dark:border-warning-900 dark:bg-warning-950/30">
                        <div className="flex items-start gap-2">
                            <IconAlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 text-warning-700 dark:text-warning-400" />
                            <div>
                                <p className="text-sm font-semibold text-warning-900 dark:text-warning-200">{t("kitchen.unmappedCategories")}</p>
                                <p className="mt-1 text-sm text-warning-800 dark:text-warning-300">
                                    {unmappedCategories.map((category) => category.name).join(", ")}
                                </p>
                                <p className="mt-1 text-xs text-warning-700 dark:text-warning-400">
                                    Produk aktif pada kategori ini tidak akan muncul di KDS sampai dipetakan.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : null}

                <Table.Card>
                    <Table>
                        <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("kitchen.station")}</Table.Th>
                            <Table.Th>{t("common.labels.category")}</Table.Th>
                            <Table.Th>{t("kitchen.users")}</Table.Th>
                            <Table.Th>{t("kitchen.productOverride")}</Table.Th>
                            <Table.Th>{t("common.labels.status")}</Table.Th>
                            <Table.Th className="text-right">{t("common.labels.action")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {stations.length === 0 ? (
                            <Table.Empty colSpan={6} message={t("kitchen.noStationsForOutlet")} />
                        ) : (
                            stations.map((station) => (
                                <Table.Tr key={station.id}>
                                    <Table.Td>
                                        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                                            <IconToolsKitchen2 size={16} strokeWidth={1.8} className="text-primary-600" />
                                            {station.name}
                                        </div>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Urutan {station.sort_order}</p>
                                    </Table.Td>
                                    <Table.Td className="text-slate-700 dark:text-slate-300">{station.category_ids?.length ?? 0}</Table.Td>
                                    <Table.Td className="text-slate-700 dark:text-slate-300">{station.user_ids?.length ?? 0}</Table.Td>
                                    <Table.Td className="text-slate-700 dark:text-slate-300">{station.product_ids?.length ?? 0}</Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                                station.is_active
                                                    ? "bg-success-50 text-success-700 dark:bg-success-950/30 dark:text-success-400"
                                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                            }`}
                                        >
                                            {station.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex justify-end gap-2">
                                            <IconButton
                                                label={`Ubah ${station.name}`}
                                                variant="secondary"
                                                onClick={() => openEdit(station)}
                                            >
                                                <IconPencil size={16} strokeWidth={1.8} />
                                            </IconButton>
                                            <IconButton
                                                label={`Hapus ${station.name}`}
                                                variant="secondary"
                                                onClick={() => setConfirmingStation(station)}
                                                className="border-danger-200 text-danger-600 hover:bg-danger-50"
                                            >
                                                <IconTrash size={16} strokeWidth={1.8} />
                                            </IconButton>
                                        </div>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        )}
                    </Table.Tbody>
                    </Table>
                </Table.Card>
            </div>

            <Modal open={modalOpen} onClose={closeModal} title={editing ? t("kitchen.editStation") : t("kitchen.addStation")} size="2xl">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label={t("kitchen.outlet")} error={form.errors.outlet_id}>
                            <Select
                                value={form.data.outlet_id ?? ""}
                                onChange={(event) => form.setData("outlet_id", event.target.value)}
                            >
                                <option value="">{t("kitchen.legacyNoOutlet")}</option>
                                {outlets.map((outlet) => (
                                    <option key={outlet.id} value={outlet.id}>
                                        {outlet.name} ({outlet.code})
                                    </option>
                                ))}
                            </Select>
                        </Field>

                        <Field label={t("kitchen.stationName")} error={form.errors.name}>
                            <Input
                                type="text"
                                value={form.data.name}
                                onChange={(event) => form.setData("name", event.target.value)}
                                placeholder={t("kitchen.hotKitchen")}
                            />
                        </Field>

                        <Field label={t("common.labels.sortOrder")} error={form.errors.sort_order}>
                            <Input
                                type="number"
                                value={form.data.sort_order}
                                onChange={(event) => form.setData("sort_order", Number(event.target.value) || 0)}
                            />
                        </Field>

                        <label className="flex items-center gap-2 pt-7 text-sm text-slate-700">
                            <Checkbox
                                checked={Boolean(form.data.is_active)}
                                onChange={(event) => form.setData("is_active", event.target.checked)}
                            />{t("kitchen.stationActive")}</label>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="mb-1 text-sm font-medium text-slate-700">{t("kitchen.categoryMapping")}</p>
                            <Checklist
                                items={categoryItems}
                                selected={form.data.category_ids ?? []}
                                onToggle={(id) => toggleArray("category_ids", id)}
                                emptyLabel={t("kitchen.noCategories")}
                            />
                            {form.errors.category_ids ? (
                                <p className="mt-1 text-xs text-danger-600">{form.errors.category_ids}</p>
                            ) : null}
                        </div>

                        <div>
                            <p className="mb-1 text-sm font-medium text-slate-700">{t("kitchen.kitchenUsers")}</p>
                            <Checklist
                                items={userItems}
                                selected={form.data.user_ids ?? []}
                                onToggle={(id) => toggleArray("user_ids", id)}
                                emptyLabel={t("kitchen.noKitchenUsers")}
                            />
                            {form.errors.user_ids ? (
                                <p className="mt-1 text-xs text-danger-600">{form.errors.user_ids}</p>
                            ) : null}
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-700">{t("kitchen.productOverride")}</p>
                            <div className="relative">
                                <IconSearch
                                    size={15}
                                    strokeWidth={1.8}
                                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <Input
                                    type="search"
                                    aria-label={t("kitchen.searchProduct")}
                                    value={productSearch}
                                    onChange={(event) => setProductSearch(event.target.value)}
                                    placeholder={t("kitchen.searchProductPlaceholder")}
                                    className="w-56 pl-7"
                                />
                            </div>
                        </div>
                        <Checklist
                            items={productItems}
                            selected={form.data.product_ids ?? []}
                            onToggle={(id) => toggleArray("product_ids", id)}
                            emptyLabel={t("kitchen.noMatchingProducts")}
                        />
                        {form.errors.product_ids ? (
                            <p className="mt-1 text-xs text-danger-600">{form.errors.product_ids}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-slate-500">
                            Override produk menang atas mapping kategori. Maksimal 100 produk ditampilkan; gunakan pencarian.
                        </p>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <Button variant="secondary" onClick={closeModal}>
                            {t("common.buttons.cancel")}
                        </Button>
                        <Button type="submit" loading={form.processing}>
                            <IconDeviceFloppy size={16} strokeWidth={1.8} />
                            {t("common.buttons.save")}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmingStation)}
                onClose={() => setConfirmingStation(null)}
                onConfirm={destroy}
                title={t("kitchen.deleteStation")}
                description={`Hapus station "${confirmingStation?.name}"?`}
            />
        </DashboardLayout>
    );
}