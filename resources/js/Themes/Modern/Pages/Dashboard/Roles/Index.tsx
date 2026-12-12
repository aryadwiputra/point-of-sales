import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useAuthorization } from '@/Utils/authorization';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCheck,
    IconPencilCog,
    IconShield,
    IconTrash,
    IconUserShield,
} from '@tabler/icons-react';
import type { RoleEntity, NamedEntity, Paginated } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import ConfirmDialog from '@/Themes/Modern/Components/UI/ConfirmDialog';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import Select from '@/Themes/Modern/Components/UI/Select';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';
import { Field, Input } from '@/Themes/Modern/Components/UI/Field';

function RoleCard({ role, onEdit, onDelete, canUpdate, canDelete }) {
    const { t } = useTranslation();
    return (
        <Card
            className="flex h-full flex-col overflow-hidden transition-all hover:shadow-lg"
            bodyClassName="!p-0"
        >
            <div className="border-b border-[var(--m-border)] p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--m-accent)] to-[var(--m-accent-text)] text-white">
                        <IconUserShield size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold capitalize text-[var(--m-text)]">
                            {role.name}
                        </h3>
                        <p className="text-sm text-[var(--m-muted)]">
                            {role.permissions.length} hak akses
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex-1 bg-[var(--m-surface-tint)] p-4">
                <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                    {role.permissions.slice(0, 8).map((permission, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--m-accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--m-accent-text)]"
                        >
                            <IconShield size={10} />
                            {permission.name}
                        </span>
                    ))}
                    {role.permissions.length > 8 && (
                        <span className="px-2 py-0.5 text-xs font-medium text-[var(--m-muted)]">
                            +{role.permissions.length - 8} lainnya
                        </span>
                    )}
                </div>
            </div>

            {(canUpdate || canDelete) && (
                <div className="flex border-t border-[var(--m-border)]">
                    {canUpdate && (
                        <Button
                            variant="ghost"
                            onClick={onEdit}
                            className="flex-1 !h-auto !rounded-none py-3 text-[var(--m-warning)] hover:bg-[var(--m-warning)]/10"
                        >
                            <IconPencilCog size={16} />
                            <span>{t('common.buttons.edit')}</span>
                        </Button>
                    )}
                    {canUpdate && canDelete && (
                        <div className="w-px bg-[var(--m-border)]" />
                    )}
                    {canDelete && (
                        <Button
                            variant="ghost"
                            onClick={onDelete}
                            className="flex-1 !h-auto !rounded-none py-3 text-[var(--m-danger)] hover:bg-[var(--m-danger)]/10"
                        >
                            <IconTrash size={16} />
                            <span>{t('common.buttons.delete')}</span>
                        </Button>
                    )}
                </div>
            )}
        </Card>
    );
}

export default function Index() {
    const { roles, permissions, errors } = usePage<{
        roles: Paginated<RoleEntity>;
        permissions: NamedEntity[];
        errors: Record<string, string>;
    }>().props;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreateRoles = can('roles-create');
    const canUpdateRoles = can('roles-update');
    const canDeleteRoles = can('roles-delete');
    const [confirmingRole, setConfirmingRole] = useState(null);
    const [search, setSearch] = useState('');

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route('roles.index'), { search });
    };

    const {
        data,
        setData,
        transform,
        post,
        delete: destroy,
    } = useForm({
        id: '',
        name: '',
        selectedPermission: [],
        isUpdate: false,
        isOpen: false,
    });

    const setSelectedPermission = (value) =>
        setData('selectedPermission', value);

    transform((data) => ({
        ...data,
        selectedPermission: data.selectedPermission.map(
            (permission) => permission.id
        ),
        _method: data.isUpdate === true ? 'put' : 'post',
    }));

    const saveRole = async (e) => {
        e.preventDefault();
        post(route('roles.store'), {
            onSuccess: () =>
                setData({ selectedPermission: [], name: '', isOpen: false }),
        });
    };

    const updateRole = async (e) => {
        e.preventDefault();
        post(route('roles.update', data.id), {
            onSuccess: () =>
                setData({
                    id: '',
                    name: '',
                    selectedPermission: [],
                    isUpdate: false,
                    isOpen: false,
                }),
        });
    };

    const handleEdit = (role) => {
        setData({
            id: role.id,
            selectedPermission: role.permissions,
            name: role.name,
            isUpdate: true,
            isOpen: true,
        });
    };

    const handleDelete = (roleId) => {
        setConfirmingRole(roleId);
    };

    const confirmDeleteRole = () => {
        if (!confirmingRole) return;
        destroy(route('roles.destroy', confirmingRole), {
            onFinish: () => setConfirmingRole(null),
        });
    };

    return (
        <>
            <Head title={t('users.accessGroup')} />

            <PageHeader
                title={t('users.accessGroup')}
                description={`${roles.total || roles.data?.length || 0} group terdaftar`}
                actions={
                    canCreateRoles && (
                        <Button onClick={() => setData('isOpen', true)}>
                            <IconCirclePlus size={18} strokeWidth={1.5} />{t('roles.addGroup')}
                        </Button>
                    )
                }
            />

            <form onSubmit={submitSearch} className="mb-4 w-full sm:w-80">
                <SearchInput
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    label={t('roles.searchLabel')}
                    placeholder={t('roles.searchPlaceholder')}
                />
            </form>

            <DialogShell
                open={data.isOpen}
                onClose={() =>
                    setData({
                        isOpen: false,
                        id: '',
                        name: '',
                        selectedPermission: [],
                        isUpdate: false,
                    })
                }
                title={
                    <span className="flex items-center gap-2">
                        <IconUserShield size={20} strokeWidth={1.5} />
                        {data.isUpdate ? t('roles.updateGroupTitle') : t('roles.addGroupTitle')}
                    </span>
                }
                size="2xl"
                footer={
                    <Button type="submit" form="role-form" fullWidth>
                        <IconPencilCheck size={18} />
                        {t('common.buttons.save')}
                    </Button>
                }
            >
                <form id="role-form" onSubmit={data.isUpdate ? updateRole : saveRole}>
                    <div className="mb-4">
                        <Field label={t('roles.groupName')} error={errors.name} required>
                            <Input
                                type="text"
                                placeholder={t('roles.groupNamePlaceholder')}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                            />
                        </Field>
                    </div>
                    <div className="mb-4">
                        <Field label={t('roles.selectPermissions')} error={errors.selectedPermission}>
                            <Select
                                multiple
                                value={data.selectedPermission.map((permission) => String(permission.id))}
                                onChange={(event) =>
                                    setSelectedPermission(
                                        Array.from(event.target.selectedOptions)
                                            .map((option) => permissions.find((permission) => String(permission.id) === option.value))
                                            .filter(Boolean)
                                    )
                                }
                                className="min-h-40"
                            >
                                {permissions.map((permission) => (
                                    <option key={permission.id} value={permission.id}>
                                        {permission.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>
                </form>
            </DialogShell>

            <ConfirmDialog
                open={Boolean(confirmingRole)}
                onClose={() => setConfirmingRole(null)}
                onConfirm={confirmDeleteRole}
                title={t('roles.deleteRole')}
                description={t('roles.deleteConfirm')}
            />

            {roles.data.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {roles.data.map((role) => (
                        <RoleCard
                            key={role.id}
                            role={role}
                            onEdit={() => handleEdit(role)}
                            onDelete={() => handleDelete(role.id)}
                            canUpdate={canUpdateRoles}
                            canDelete={canDeleteRoles}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--m-border)] bg-[var(--m-surface-solid)] py-16">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--m-surface-tint)]">
                        <IconDatabaseOff size={32} className="text-[var(--m-muted)]" strokeWidth={1.5} />
                    </div>
                    <h3 className="mb-1 text-lg font-medium text-[var(--m-text)]">{t('roles.emptyTitle')}</h3>
                    <p className="mb-4 text-sm text-[var(--m-muted)]">{t('roles.emptyDescription')}</p>
                    <Button onClick={() => setData('isOpen', true)}>
                        <IconCirclePlus size={18} />{t('roles.addGroup')}
                    </Button>
                </div>
            )}

            {roles.last_page !== 1 && <Pagination links={roles.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
