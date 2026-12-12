import { useState } from 'react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import { Head, router, useForm } from '@inertiajs/react';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import Select from '@/Themes/Modern/Components/UI/Select';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Card from '@/Themes/Modern/Components/UI/Card';
import Badge from '@/Themes/Modern/Components/UI/Badge';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import { useAuthorization } from '@/Utils/authorization';
import {
    IconAdjustments,
    IconCirclePlus,
    IconDatabaseOff,
    IconPencil,
    IconTrash,
} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/Utils/format';

const formatDelta = (value) => {
    const amount = formatNumber(Math.abs(value));
    return `${value >= 0 ? '+' : '-'}Rp${amount}`;
};

export default function Index({ groups }) {
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreate = can('modifiers-create');
    const canEdit = can('modifiers-edit');
    const canDelete = can('modifiers-delete');

    const [groupModal, setGroupModal] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);
    const [optionModal, setOptionModal] = useState(false);
    const [editingOption, setEditingOption] = useState(null);
    const [, setOptionGroupId] = useState(null);
    const [confirming, setConfirming] = useState(null);

    const groupForm = useForm({
        name: '',
        selection_type: 'single',
        min_select: 0,
        max_select: 1,
        sort_order: 0,
        is_active: true,
    });

    const optionForm = useForm({
        modifier_group_id: null,
        name: '',
        price_delta: 0,
        is_default: false,
        sort_order: 0,
        is_active: true,
    });

    const openCreateGroup = () => {
        setEditingGroup(null);
        groupForm.reset();
        groupForm.setData('sort_order', groups.length);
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
                toast.success(editingGroup ? t('modifiers.groupUpdated') : t('modifiers.groupCreated'));
                setGroupModal(false);
            },
            onError: () => toast.error(t('modifiers.groupSaveFailed')),
        };

        if (editingGroup) {
            groupForm.patch(route('modifiers.groups.update', editingGroup.id), options);
        } else {
            groupForm.post(route('modifiers.groups.store'), options);
        }
    };

    const openCreateOption = (group) => {
        setEditingOption(null);
        setOptionGroupId(group.id);
        optionForm.reset();
        optionForm.setData('modifier_group_id', group.id);
        setOptionModal(true);
    };

    const openEditOption = (group, option) => {
        setEditingOption(option);
        setOptionGroupId(group.id);
        optionForm.setData({
            modifier_group_id: group.id,
            name: option.name,
            price_delta: option.price_delta,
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
                toast.success(editingOption ? t('modifiers.optionUpdated') : t('modifiers.optionCreated'));
                setOptionModal(false);
            },
            onError: () => toast.error(t('modifiers.optionSaveFailed')),
        };

        if (editingOption) {
            optionForm.patch(route('modifiers.options.update', editingOption.id), options);
        } else {
            optionForm.post(route('modifiers.options.store'), options);
        }
    };

    const deleteGroup = (group) => {
        setConfirming({ type: 'group', item: group });
    };

    const deleteOption = (option) => {
        setConfirming({ type: 'option', item: option });
    };

    const confirmDelete = () => {
        if (!confirming) return;

        if (confirming.type === 'group') {
            router.delete(route('modifiers.groups.destroy', confirming.item.id), {
                preserveScroll: true,
                onSuccess: () => toast.success(t('modifiers.groupDeleted')),
                onError: () => toast.error(t('modifiers.groupDeleteFailed')),
                onFinish: () => setConfirming(null),
            });
            return;
        }

        router.delete(route('modifiers.options.destroy', confirming.item.id), {
            preserveScroll: true,
            onSuccess: () => toast.success(t('modifiers.optionDeleted')),
            onError: () => toast.error(t('modifiers.optionDeleteFailed')),
            onFinish: () => setConfirming(null),
        });
    };

    return (
        <>
            <Head title={t('modifiers.pageTitle')} />

            <div className="mb-6">
                <PageHeader
                    title={t('modifiers.pageTitle')}
                    description={t('modifiers.description')}
                    actions={
                        canCreate && (
                            <Button className="shadow-[var(--m-shadow-soft)]" onClick={openCreateGroup}>
                                <IconCirclePlus size={18} aria-hidden="true" />
                                {t('modifiers.addGroup')}
                            </Button>
                        )
                    }
                />
            </div>

            {groups.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {groups.map((group) => (
                        <Card key={group.id} bodyClassName="p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <IconAdjustments size={18} aria-hidden="true" className="text-[var(--m-accent)]" />
                                        <h2 className="text-base font-semibold text-[var(--m-text)]">{group.name}</h2>
                                        {!group.is_active && (
                                            <Badge tone="neutral">{t('common.labels.inactive')}</Badge>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-[var(--m-muted)]">
                                        {group.selection_type === 'single' ? t('modifiers.chooseOne') : t('modifiers.chooseMany')}
                                        {' · '}min {group.min_select}
                                        {group.max_select ? ` · ${t('modifiers.maxSelectLabel', { count: group.max_select })}` : ''}
                                        {' · '}{t('modifiers.usedByProducts', { count: group.products_count })}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    {canEdit && (
                                        <IconButton label={t('common.a11y.editName', { name: group.name })} variant="secondary" onClick={() => openEditGroup(group)}>
                                            <IconPencil size={16} aria-hidden="true" />
                                        </IconButton>
                                    )}
                                    {canDelete && (
                                        <IconButton label={t('common.a11y.deleteName', { name: group.name })} variant="ghost" onClick={() => deleteGroup(group)}>
                                            <IconTrash size={16} aria-hidden="true" />
                                        </IconButton>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 space-y-2">
                                {group.modifiers.length > 0 ? (
                                    group.modifiers.map((option) => (
                                        <div
                                            key={option.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--m-border)] px-3 py-2"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-[var(--m-text)]">{option.name}</span>
                                                <span className="text-xs font-medium text-[var(--m-muted)]">
                                                    {formatDelta(option.price_delta)}
                                                </span>
                                                {option.is_default && (
                                                    <Badge tone="accent">{t('modifiers.defaultOption')}</Badge>
                                                )}
                                                {!option.is_active && (
                                                    <Badge tone="neutral">{t('common.labels.inactive')}</Badge>
                                                )}
                                            </div>
                                            <div className="flex gap-1">
                                                {canEdit && (
                                                    <IconButton label={t('common.a11y.editName', { name: option.name })} variant="ghost" size="sm" onClick={() => openEditOption(group, option)}>
                                                        <IconPencil size={14} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                                {canDelete && (
                                                    <IconButton label={t('common.a11y.deleteName', { name: option.name })} variant="ghost" size="sm" onClick={() => deleteOption(option)}>
                                                        <IconTrash size={14} aria-hidden="true" />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-[var(--m-faint)]">{t('modifiers.noOptions')}</p>
                                )}
                            </div>

                            {canCreate && (
                                <Button variant="ghost" size="sm" className="mt-3 text-[var(--m-accent-text)]" onClick={() => openCreateOption(group)}>
                                    <IconCirclePlus size={16} aria-hidden="true" />
                                    {t('modifiers.addOption')}
                                </Button>
                            )}
                        </Card>
                    ))}
                </div>
            ) : (
                <Card bodyClassName="!p-0">
                    <EmptyState
                        icon={IconDatabaseOff}
                        title={t('modifiers.emptyTitle')}
                        description={t('modifiers.emptyDescription')}
                        action={
                            canCreate && (
                                <Button onClick={openCreateGroup}>
                                    <IconCirclePlus size={18} aria-hidden="true" />
                                    {t('modifiers.addGroup')}
                                </Button>
                            )
                        }
                    />
                </Card>
            )}

            <DialogShell
                open={groupModal}
                onClose={() => setGroupModal(false)}
                title={editingGroup ? t('modifiers.editGroupTitle') : t('modifiers.addGroupTitle')}
                size="2xl"
            >
                <form onSubmit={submitGroup} className="space-y-4">
                    <Field label={t('modifiers.groupName')} error={groupForm.errors.name}>
                        <Input
                            value={groupForm.data.name}
                            onChange={(event) => groupForm.setData('name', event.target.value)}
                            placeholder={t('modifiers.groupNamePlaceholder')}
                            required
                        />
                    </Field>
                    <Field label={t('modifiers.selectionType')} error={groupForm.errors.selection_type}>
                        <Select
                            value={groupForm.data.selection_type}
                            onChange={(event) => groupForm.setData('selection_type', event.target.value)}
                        >
                            <option value="single">{t('modifiers.single')}</option>
                            <option value="multiple">{t('modifiers.multiple')}</option>
                        </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label={t('modifiers.minSelect')} error={groupForm.errors.min_select}>
                            <Input
                                type="number"
                                min="0"
                                value={groupForm.data.min_select}
                                onChange={(event) => groupForm.setData('min_select', parseInt(event.target.value) || 0)}
                            />
                        </Field>
                        <Field label={t('modifiers.maxSelect')} error={groupForm.errors.max_select}>
                            <Input
                                type="number"
                                min="1"
                                disabled={groupForm.data.selection_type === 'single'}
                                value={groupForm.data.max_select}
                                onChange={(event) => groupForm.setData('max_select', parseInt(event.target.value) || 1)}
                            />
                        </Field>
                    </div>
                    <Field label={t('common.labels.sortOrder')} error={groupForm.errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={groupForm.data.sort_order}
                            onChange={(event) => groupForm.setData('sort_order', parseInt(event.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex cursor-pointer items-center gap-3">
                        <Checkbox
                            checked={groupForm.data.is_active}
                            onChange={(event) => groupForm.setData('is_active', event.target.checked)}
                        />
                        <span className="text-sm text-[var(--m-text)]">{t('modifiers.groupActive')}</span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setGroupModal(false)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="submit" loading={groupForm.processing}>
                            {editingGroup ? t('common.buttons.update') : t('common.buttons.save')}
                        </Button>
                    </div>
                </form>
            </DialogShell>

            <DialogShell
                open={optionModal}
                onClose={() => setOptionModal(false)}
                title={editingOption ? t('modifiers.editOptionTitle') : t('modifiers.addOptionTitle')}
                size="2xl"
            >
                <form onSubmit={submitOption} className="space-y-4">
                    <Field label={t('modifiers.optionName')} error={optionForm.errors.name}>
                        <Input
                            value={optionForm.data.name}
                            onChange={(event) => optionForm.setData('name', event.target.value)}
                            placeholder={t('modifiers.optionNamePlaceholder')}
                            required
                        />
                    </Field>
                    <Field label={t('modifiers.priceDelta')} error={optionForm.errors.price_delta}>
                        <Input
                            type="number"
                            value={optionForm.data.price_delta}
                            onChange={(event) => optionForm.setData('price_delta', parseInt(event.target.value) || 0)}
                            placeholder={t('modifiers.priceDeltaPlaceholder')}
                        />
                    </Field>
                    <Field label={t('common.labels.sortOrder')} error={optionForm.errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={optionForm.data.sort_order}
                            onChange={(event) => optionForm.setData('sort_order', parseInt(event.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex cursor-pointer items-center gap-3">
                        <Checkbox
                            checked={optionForm.data.is_default}
                            onChange={(event) => optionForm.setData('is_default', event.target.checked)}
                        />
                        <span className="text-sm text-[var(--m-text)]">{t('modifiers.defaultAuto')}</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-3">
                        <Checkbox
                            checked={optionForm.data.is_active}
                            onChange={(event) => optionForm.setData('is_active', event.target.checked)}
                        />
                        <span className="text-sm text-[var(--m-text)]">{t('modifiers.optionActive')}</span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setOptionModal(false)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="submit" loading={optionForm.processing}>
                            {editingOption ? t('common.buttons.update') : t('common.buttons.save')}
                        </Button>
                    </div>
                </form>
            </DialogShell>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={confirmDelete}
                title={confirming?.type === 'group' ? t('modifiers.deleteGroupTitle') : t('modifiers.deleteOptionTitle')}
                description={
                    confirming?.type === 'group'
                        ? t('modifiers.deleteGroupDescription', { name: confirming?.item?.name })
                        : t('modifiers.deleteOptionDescription', { name: confirming?.item?.name })
                }
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;