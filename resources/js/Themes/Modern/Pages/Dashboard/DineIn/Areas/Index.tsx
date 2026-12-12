import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconCirclePlus, IconDatabaseOff, IconPencilCog, IconTrash } from '@tabler/icons-react';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button, { IconButton } from '@/Themes/Modern/Components/UI/Button';
import Table from '@/Themes/Modern/Components/UI/Table';
import Card from '@/Themes/Modern/Components/UI/Card';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';
import { useAuthorization } from '@/Utils/authorization';

export default function Index({ areas }) {
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreate = can('dine-tables-create');
    const canUpdate = can('dine-tables-access');
    const canDelete = can('dine-tables-access');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingArea, setEditingArea] = useState(null);
    const [confirmingArea, setConfirmingArea] = useState(null);
    const { data, setData, post, patch, processing, errors, reset } = useForm({
        name: '',
        sort_order: 0,
        is_active: true,
    });

    const openCreate = () => {
        setEditingArea(null);
        reset();
        setData('sort_order', areas.length);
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
            toast.success(editingArea ? t('dineIn.areaUpdated') : t('dineIn.areaAdded'));
            setModalOpen(false);
        };
        const onError = () => toast.error(t('dineIn.areaSaveFailed'));

        if (editingArea) {
            patch(route('dine-areas.update', editingArea.id), { onSuccess, onError });
        } else {
            post(route('dine-areas.store'), { onSuccess, onError });
        }
    };

    const handleDelete = () => {
        if (!confirmingArea) return;
        router.delete(route('dine-areas.destroy', confirmingArea.id), {
            onSuccess: () => toast.success(t('dineIn.areaDeleted')),
            onError: () => toast.error(t('dineIn.areaDeleteFailed')),
            onFinish: () => setConfirmingArea(null),
        });
    };

    return (
        <>
            <Head title={t('dineIn.areasTitle')} />

            <PageHeader
                title={t('dineIn.areasTitle')}
                description={`${areas.length} area terdaftar`}
                actions={
                    canCreate && (
                        <Button onClick={openCreate}>
                            <IconCirclePlus size={18} strokeWidth={1.5} />{t('dineIn.addArea')}
                        </Button>
                    )
                }
            />

            {areas.length > 0 ? (
                <Card title={t('dineIn.areaListTitle')} bodyClassName="!p-0">
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th className="w-10">{t('common.labels.no')}</Table.Th>
                                <Table.Th>{t('dineIn.areaName')}</Table.Th>
                                <Table.Th>{t('dineIn.tableCount')}</Table.Th>
                                <Table.Th>{t('common.labels.status')}</Table.Th>
                                <Table.Th></Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {areas.map((area, i) => (
                                <Table.Tr key={area.id}>
                                    <Table.Td className="text-center">{i + 1}</Table.Td>
                                    <Table.Td>
                                        <p className="text-sm font-medium text-[var(--m-text)]">{area.name}</p>
                                    </Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-[var(--m-muted)]">
                                            {t('dineIn.tableCountValue', { count: area.tables?.length ?? 0 })}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                area.is_active
                                                    ? 'bg-[var(--m-success)]/10 text-[var(--m-success)]'
                                                    : 'bg-[var(--m-surface-tint)] text-[var(--m-muted)]'
                                            }`}
                                        >
                                            {area.is_active ? t('common.labels.active') : t('common.labels.inactive')}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex gap-2 justify-end">
                                            {canUpdate && (
                                                <IconButton
                                                    label={`Edit ${area.name}`}
                                                    variant="secondary"
                                                    onClick={() => openEdit(area)}
                                                >
                                                    <IconPencilCog size={16} strokeWidth={1.5} />
                                                </IconButton>
                                            )}
                                            {canDelete && (
                                                <IconButton
                                                    label={t('common.a11y.deleteName', { name: area.name })}
                                                    variant="secondary"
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
                </Card>
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t('dineIn.noAreasTitle')}
                    description={t('dineIn.noAreasHint')}
                    action={
                        canCreate && (
                            <Button onClick={openCreate}>
                                <IconCirclePlus size={18} />{t('dineIn.addArea')}
                            </Button>
                        )
                    }
                />
            )}

            <DialogShell
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingArea ? t('dineIn.editArea') : t('dineIn.addArea')}
                size="2xl"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="submit" form="dine-area-form" loading={processing}>
                            {editingArea ? t('common.buttons.save') : t('common.buttons.add')}
                        </Button>
                    </>
                }
            >
                <form id="dine-area-form" onSubmit={submit} className="space-y-4">
                    <Field label={t('dineIn.areaName')} error={errors.name} required>
                        <Input
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder={t('dineIn.areaPlaceholder')}
                            required
                        />
                    </Field>
                    <Field label={t('common.labels.sortOrder')} error={errors.sort_order}>
                        <Input
                            type="number"
                            min="0"
                            value={data.sort_order}
                            onChange={(e) => setData('sort_order', parseInt(e.target.value) || 0)}
                        />
                    </Field>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                        />
                        <span className="text-sm text-[var(--m-text)]">{t('dineIn.areaActive')}</span>
                    </label>
                </form>
            </DialogShell>

            <ConfirmDialog
                open={Boolean(confirmingArea)}
                onClose={() => setConfirmingArea(null)}
                onConfirm={handleDelete}
                title={t('dineIn.deleteArea')}
                description={t('dineIn.deleteAreaDescription', { name: confirmingArea?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
