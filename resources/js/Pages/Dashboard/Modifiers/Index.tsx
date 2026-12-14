import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router, useForm } from "@inertiajs/react";
import Button, { IconButton } from "@/Components/UI/Button";
import Checkbox from "@/Components/UI/Checkbox";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import Modal from "@/Components/UI/Modal";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Select from "@/Components/UI/Select";
import PageHeader from "@/Components/UI/PageHeader";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconAdjustments,
    IconCirclePlus,
    IconDatabaseOff,
    IconPencil,
    IconTrash,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import { formatNumber } from "@/Utils/format";
const formatDelta = (value) => {
    const amount = formatNumber(Math.abs(value));
    return `${value >= 0 ? "+" : "-"}Rp${amount}`;
};

export default function Index({ groups }) {
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreate = can("modifiers-create");
    const canEdit = can("modifiers-edit");
    const canDelete = can("modifiers-delete");

    const [groupModal, setGroupModal] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);
    const [optionModal, setOptionModal] = useState(false);
    const [editingOption, setEditingOption] = useState(null);
    const [, setOptionGroupId] = useState(null);
    const [confirming, setConfirming] = useState(null);

    const groupForm = useForm({
        name: "",
        selection_type: "single",
        min_select: 0,
        max_select: 1,
        sort_order: 0,
        is_active: true,
    });

    const optionForm = useForm({
        modifier_group_id: null,
        name: "",
        price_delta: 0,
        cost: 0,
        is_default: false,
        sort_order: 0,
        is_active: true,
    });

    const openCreateGroup = () => {
        setEditingGroup(null);
        groupForm.reset();
        groupForm.setData("sort_order", groups.length);
        setGroupModal(true);
    };

    const openEditGroup = (group) => {
        setEditingGroup(group);
        groupForm.setData({
            name: group.name,
            selection_type: group.selection_type,
            min_select: group.min_select,
            max_select: group.max_select ?? 0,
            sort_order: group.sort_order,
            is_active: group.is_active,
        });
        setGroupModal(true);
    };

    const submitGroup = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(editingGroup ? t("modifiers.groupUpdated") : t("modifiers.groupCreated"));
                setGroupModal(false);
            },
            onError: () => toast.error(t("modifiers.groupSaveFailed")),
        };

        if (editingGroup) {
            groupForm.patch(route("modifiers.groups.update", editingGroup.id), options);
        } else {
            groupForm.post(route("modifiers.groups.store"), options);
        }
    };

    const openCreateOption = (group) => {
        setEditingOption(null);
        setOptionGroupId(group.id);
        optionForm.reset();
        optionForm.setData("modifier_group_id", group.id);
        setOptionModal(true);
    };

    const openEditOption = (group, option) => {
        setEditingOption(option);
        setOptionGroupId(group.id);
        optionForm.setData({
            modifier_group_id: group.id,
            name: option.name,
            price_delta: option.price_delta,
            cost: option.cost ?? 0,
            is_default: option.is_default,
            sort_order: option.sort_order,
            is_active: option.is_active,
        });
        setOptionModal(true);
    };

    const submitOption = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(editingOption ? t("modifiers.optionUpdated") : t("modifiers.optionCreated"));
                setOptionModal(false);
            },
            onError: () => toast.error(t("modifiers.optionSaveFailed")),
        };

        if (editingOption) {
            optionForm.patch(route("modifiers.options.update", editingOption.id), options);
        } else {
            optionForm.post(route("modifiers.options.store"), options);
        }
    };

    const deleteGroup = (group) => {
        setConfirming({ type: "group", item: group });
    };

    const deleteOption = (option) => {
        setConfirming({ type: "option", item: option });
    };

    const confirmDelete = () => {
        if (!confirming) return;

        if (confirming.type === "group") {
            router.delete(route("modifiers.groups.destroy", confirming.item.id), {
                preserveScroll: true,
                onSuccess: () => toast.success(t("modifiers.groupDeleted")),
                onError: () => toast.error(t("modifiers.groupDeleteFailed")),
                onFinish: () => setConfirming(null),
            });
            return;
        }

        router.delete(route("modifiers.options.destroy", confirming.item.id), {
            preserveScroll: true,
            onSuccess: () => toast.success(t("modifiers.optionDeleted")),
            onError: () => toast.error(t("modifiers.optionDeleteFailed")),
            onFinish: () => setConfirming(null),
        });
    };

    return (
        <>
            <Head title={t("modifiers.pageTitle")} />

            <div className="mb-6">
                <PageHeader
                    title={t("modifiers.pageTitle")}
                    description={t("modifiers.description")}
                    actions={
                        canCreate && (
                            <Button
                                className="shadow-lg shadow-primary-500/30"
                                onClick={openCreateGroup}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t("modifiers.addGroup")}</Button>
                        )
                    }
                />
            </div>

            {groups.length > 0 ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {groups.map((group) => (
                        <div
                            key={group.id}
                            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <IconAdjustments size={18} className="text-primary-500" strokeWidth={1.5} />
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                            {group.name}
                                        </h2>
                                        {!group.is_active && (
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{t("common.labels.inactive")}</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        {group.selection_type === "single"
                                            ? t("modifiers.chooseOne")
                                            : t("modifiers.chooseMany")}
                                        {" · "}min {group.min_select}
                                        {group.max_select
                                            ? ` · ${t("modifiers.maxSelectLabel", { count: group.max_select })}`
                                            : ""}
                                        {" · "}{t("modifiers.usedByProducts", { count: group.products_count })}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    {canEdit && (
                                        <IconButton
                                            label={`Edit ${group.name}`}
                                            variant="secondary"
                                            onClick={() => openEditGroup(group)}
                                            className="bg-warning-100 text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400"
                                        >
                                            <IconPencil size={16} strokeWidth={1.5} />
                                        </IconButton>
                                    )}
                                    {canDelete && (
                                        <IconButton
                                            label={t("common.a11y.deleteName", { name: group.name })}
                                            variant="secondary"
                                            onClick={() => deleteGroup(group)}
                                            className="bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400"
                                        >
                                            <IconTrash size={16} strokeWidth={1.5} />
                                        </IconButton>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 space-y-2">
                                {group.modifiers.length > 0 ? (
                                    group.modifiers.map((option) => (
                                        <div
                                            key={option.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-slate-800 dark:text-slate-200">
                                                    {option.name}
                                                </span>
                                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                    {formatDelta(option.price_delta)}
                                                </span>
                                                {option.is_default && (
                                                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300">{t("modifiers.defaultOption")}</span>
                                                )}
                                                {!option.is_active && (
                                                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{t("common.labels.inactive")}</span>
                                                )}
                                            </div>
                                            <div className="flex gap-1">
                                                {canEdit && (
                                                    <IconButton
                                                        label={`Edit ${option.name}`}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => openEditOption(group, option)}
                                                        className="bg-warning-100 text-warning-600 hover:bg-warning-200 dark:border-warning-800 dark:bg-warning-900/50 dark:text-warning-400"
                                                    >
                                                        <IconPencil size={14} strokeWidth={1.5} />
                                                    </IconButton>
                                                )}
                                                {canDelete && (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: option.name })}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => deleteOption(option)}
                                                        className="bg-danger-100 text-danger-600 hover:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/50 dark:text-danger-400"
                                                    >
                                                        <IconTrash size={14} strokeWidth={1.5} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-slate-400 dark:text-slate-500">{t("modifiers.noOptions")}</p>
                                )}
                            </div>

                            {canCreate && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mt-3 text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                    onClick={() => openCreateOption(group)}
                                >
                                    <IconCirclePlus size={16} strokeWidth={1.5} />{t("modifiers.addOption")}</Button>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">{t("modifiers.emptyTitle")}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{t("modifiers.emptyDescription")}</p>
                    {canCreate && (
                        <Button onClick={openCreateGroup}>
                            <IconCirclePlus size={18} />{t("modifiers.addGroup")}</Button>
                    )}
                </div>
            )}

            <Modal
                open={groupModal}
                onClose={() => setGroupModal(false)}
                title={editingGroup ? t("modifiers.editGroupTitle") : t("modifiers.addGroupTitle")}
                size="2xl"
            >
                <form onSubmit={submitGroup} className="space-y-4">
                    <Field label={t("modifiers.groupName")} error={groupForm.errors.name} required>
                        <Input
                            value={groupForm.data.name}
                            onChange={(event) => groupForm.setData("name", event.target.value)}
                            placeholder={t("modifiers.groupNamePlaceholder")}
                            required
                        />
                    </Field>
                    <Field label={t("modifiers.selectionType")} error={groupForm.errors.selection_type}>
                        <Select
                            value={groupForm.data.selection_type}
                            onChange={(event) => groupForm.setData("selection_type", event.target.value)}
                        >
                            <option value="single">{t("modifiers.single")}</option>
                            <option value="multiple">{t("modifiers.multiple")}</option>
                        </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label={t("modifiers.minSelect")} error={groupForm.errors.min_select}>
                            <Input
                                type="number"
                                min="0"
                                value={groupForm.data.min_select}
                                onChange={(event) => groupForm.setData("min_select", parseInt(event.target.value) || 0)}
                            />
                        </Field>
                        <Field label={t("modifiers.maxSelect")} error={groupForm.errors.max_select}>
                            <Input
                                type="number"
                                min="1"
                                disabled={groupForm.data.selection_type === "single"}
                                value={groupForm.data.max_select}
                                onChange={(event) => groupForm.setData("max_select", parseInt(event.target.value) || 1)}
                            />
                        </Field>
                    </div>
                    <Field label={t("common.labels.sortOrder")} error={groupForm.errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={groupForm.data.sort_order}
                            onChange={(event) => groupForm.setData("sort_order", parseInt(event.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={groupForm.data.is_active}
                            onChange={(event) => groupForm.setData("is_active", event.target.checked)}
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{t("modifiers.groupActive")}</span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setGroupModal(false)}>
                            {t("common.buttons.cancel")}
                        </Button>
                        <Button type="submit" loading={groupForm.processing}>
                            {editingGroup ? t("common.buttons.update") : t("common.buttons.save")}
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={optionModal}
                onClose={() => setOptionModal(false)}
                title={editingOption ? t("modifiers.editOptionTitle") : t("modifiers.addOptionTitle")}
                size="2xl"
            >
                <form onSubmit={submitOption} className="space-y-4">
                    <Field label={t("modifiers.optionName")} error={optionForm.errors.name} required>
                        <Input
                            value={optionForm.data.name}
                            onChange={(event) => optionForm.setData("name", event.target.value)}
                            placeholder={t("modifiers.optionNamePlaceholder")}
                            required
                        />
                    </Field>
                    <Field label={t("modifiers.priceDelta")} error={optionForm.errors.price_delta}>
                        <Input
                            type="number"
                            value={optionForm.data.price_delta}
                            onChange={(event) => optionForm.setData("price_delta", parseInt(event.target.value) || 0)}
                            placeholder={t("modifiers.priceDeltaPlaceholder")}
                        />
                    </Field>
                    <Field
                        label={t("modifiers.cost")}
                        hint={t("modifiers.costHint")}
                        error={optionForm.errors.cost}
                    >
                        <Input
                            type="number"
                            min="0"
                            value={optionForm.data.cost}
                            onChange={(event) => optionForm.setData("cost", parseInt(event.target.value) || 0)}
                            placeholder={t("modifiers.costPlaceholder")}
                        />
                    </Field>
                    <Field label={t("common.labels.sortOrder")} error={optionForm.errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={optionForm.data.sort_order}
                            onChange={(event) => optionForm.setData("sort_order", parseInt(event.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={optionForm.data.is_default}
                            onChange={(event) => optionForm.setData("is_default", event.target.checked)}
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{t("modifiers.defaultAuto")}</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={optionForm.data.is_active}
                            onChange={(event) => optionForm.setData("is_active", event.target.checked)}
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">{t("modifiers.optionActive")}</span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setOptionModal(false)}>
                            {t("common.buttons.cancel")}
                        </Button>
                        <Button type="submit" loading={optionForm.processing}>
                            {editingOption ? t("common.buttons.update") : t("common.buttons.save")}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={confirmDelete}
                title={confirming?.type === "group"
                    ? t("modifiers.deleteGroupTitle")
                    : t("modifiers.deleteOptionTitle")}
                description={
                    confirming?.type === "group"
                        ? t("modifiers.deleteGroupDescription", { name: confirming?.item?.name })
                        : t("modifiers.deleteOptionDescription", { name: confirming?.item?.name })
                }
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;