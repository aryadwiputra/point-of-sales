import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import { Head, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Components/UI/Button";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
} from "@tabler/icons-react";
import Table from "@/Components/UI/Table";
import EmptyState from "@/Components/UI/EmptyState";
import Modal from "@/Components/UI/Modal";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Index({ areas }) {
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreate = can("dine-tables-create");
    const canUpdate = can("dine-tables-access");
    const canDelete = can("dine-tables-access");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingArea, setEditingArea] = useState(null);
    const [confirmingArea, setConfirmingArea] = useState(null);
    const { data, setData, post, patch, processing, errors, reset } = useForm({
        name: "",
        sort_order: 0,
        is_active: true,
    });

    const openCreate = () => {
        setEditingArea(null);
        reset();
        setData("sort_order", areas.length);
        setModalOpen(true);
    };

    const openEdit = (area) => {
        setEditingArea(area);
        setData({
            name: area.name,
            sort_order: area.sort_order,
            is_active: area.is_active,
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const onSuccess = () => {
            toast.success(editingArea ? t("dineIn.areaUpdated") : t("dineIn.areaAdded"));
            setModalOpen(false);
        };
        const onError = () => toast.error(t("dineIn.areaSaveFailed"));

        if (editingArea) {
            patch(route("dine-areas.update", editingArea.id), { onSuccess, onError });
        } else {
            post(route("dine-areas.store"), { onSuccess, onError });
        }
    };

    const handleDelete = () => {
        if (!confirmingArea) return;
        router.delete(route("dine-areas.destroy", confirmingArea.id), {
            onSuccess: () => toast.success(t("dineIn.areaDeleted")),
            onError: () => toast.error(t("dineIn.areaDeleteFailed")),
            onFinish: () => setConfirmingArea(null),
        });
    };

    return (
        <>
            <Head title={t("dineIn.areasTitle")} />

            <PageHeader
                className="mb-6"
                title={t("dineIn.areasTitle")}
                description={`${areas.length} area terdaftar`}
                actions={
                    canCreate && (
                        <Button
                            className="shadow-lg shadow-primary-500/30"
                            onClick={openCreate}
                        >
                            <IconCirclePlus size={18} strokeWidth={1.5} />{t("dineIn.addArea")}</Button>
                    )
                }
            />

            {areas.length > 0 ? (
                <Table.Card title={t("dineIn.areaListTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th className="w-10">{t("common.labels.no")}</Table.Th>
                                <Table.Th>{t("dineIn.areaName")}</Table.Th>
                                <Table.Th>{t("dineIn.tableCount")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th></Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {areas.map((area, i) => (
                                <Table.Tr
                                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    key={area.id}
                                >
                                    <Table.Td className="text-center">{++i}</Table.Td>
                                    <Table.Td>
                                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {area.name}
                                        </p>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-slate-500 dark:text-slate-400">
                                            {t("dineIn.tableCountValue", { count: area.tables?.length ?? 0 })}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                area.is_active
                                                    ? "bg-success-100 text-success-700 dark:bg-success-900/50 dark:text-success-400"
                                                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                            }`}
                                        >
                                            {area.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex gap-2 justify-end">
                                            {canUpdate && (
                                                <IconButton
                                                    label={`Edit ${area.name}`}
                                                    variant="secondary"
                                                    className="text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400"
                                                    onClick={() => openEdit(area)}
                                                >
                                                    <IconPencilCog size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                            {canDelete && (
                                                <IconButton
                                                    label={t("common.a11y.deleteName", { name: area.name })}
                                                    variant="secondary"
                                                    className="text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400"
                                                    onClick={() => setConfirmingArea(area)}
                                                >
                                                    <IconTrash size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                        </div>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.Card>
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t("dineIn.noAreasTitle")}
                    description={t("dineIn.noAreasHint")}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                    action={
                        canCreate && (
                            <Button onClick={openCreate}>
                                <IconCirclePlus size={18} />{t("dineIn.addArea")}</Button>
                        )
                    }
                />
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingArea ? t("dineIn.editArea") : t("dineIn.addArea")}
                size="2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <Field label={t("dineIn.areaName")} error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(e) => setData("name", e.target.value)}
                            placeholder={t("dineIn.areaPlaceholder")}
                            required
                        />
                    </Field>
                    <Field label={t("common.labels.sortOrder")} error={errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={data.sort_order}
                            onChange={(e) => setData("sort_order", parseInt(e.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={data.is_active}
                            onChange={(e) => setData("is_active", e.target.checked)}
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{t("dineIn.areaActive")}</span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            variant="secondary"
                            onClick={() => setModalOpen(false)}
                        >
                            {t("common.buttons.cancel")}
                        </Button>
                        <Button type="submit" loading={processing}>
                            {editingArea ? t("common.buttons.update") : t("common.buttons.save")}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmingArea)}
                onClose={() => setConfirmingArea(null)}
                onConfirm={handleDelete}
                title={t("dineIn.deleteArea")}
                description={t("dineIn.deleteAreaDescription", { name: confirmingArea?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
