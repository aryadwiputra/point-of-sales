import { useState } from 'react';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { useTranslation } from 'react-i18next';
import { useAuthorization } from '@/Utils/authorization';
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconLayoutGrid,
    IconList,
    IconMail,
    IconPencilCog,
    IconShield,
    IconTrash,
} from '@tabler/icons-react';
import type { UserEntity, Paginated } from '@/Types';
import DashboardLayout from '@/Themes/Modern/Layouts/DashboardLayout';
import PageHeader from '@/Themes/Modern/Components/UI/PageHeader';
import Button, { IconButton, buttonStyles } from '@/Themes/Modern/Components/UI/Button';
import Card from '@/Themes/Modern/Components/UI/Card';
import Checkbox from '@/Themes/Modern/Components/UI/Checkbox';
import SearchInput from '@/Themes/Modern/Components/UI/SearchInput';
import Table from '@/Themes/Modern/Components/UI/Table';
import EmptyState from '@/Themes/Modern/Components/UI/EmptyState';
import Pagination from '@/Themes/Modern/Components/UI/Pagination';

function UserCard({ user, isSelected, onSelect, onDelete, canUpdate, canDelete }) {
    const { t } = useTranslation();
    const avatarUrl = user.avatar;
    const initial =
        user.name?.charAt(0)?.toUpperCase() ||
        user.email?.charAt(0)?.toUpperCase() ||
        '?';

    return (
        <Card
            className={`group !border-2 overflow-hidden transition-all duration-200 ${
                isSelected
                    ? '!border-[var(--m-accent)]'
                    : ''
            }`}
            bodyClassName="!p-0"
        >
            <div className="flex items-start justify-between p-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[var(--m-accent)] to-[var(--m-accent-text)] text-lg font-bold text-white">
                        {avatarUrl ? (
                            <img src={avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                        ) : (
                            initial
                        )}
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-[var(--m-text)]">
                            {user.name}
                        </h3>
                        <p className="flex items-center gap-1 text-sm text-[var(--m-muted)]">
                            <IconMail size={14} />
                            {user.email}
                        </p>
                    </div>
                </div>
                {canDelete && (
                    <Checkbox
                        value={user.id}
                        onChange={onSelect}
                        checked={isSelected}
                        aria-label={t('common.a11y.selectName', { name: user.name })}
                    />
                )}
            </div>

            <div className="px-4 pb-3">
                <div className="flex flex-wrap gap-1.5">
                    {user.roles.map((role, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--m-accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--m-accent-text)]"
                        >
                            <IconShield size={12} />
                            {role.name}
                        </span>
                    ))}
                </div>
            </div>

            {(canUpdate || canDelete) && (
                <div className="flex border-t border-[var(--m-border)]">
                    {canUpdate && (
                        <Link
                            href={route('users.edit', user.id)}
                            className="flex flex-1 items-center justify-center gap-1.5 py-3 text-sm font-medium text-[var(--m-warning)] transition-colors hover:bg-[var(--m-warning)]/10"
                        >
                            <IconPencilCog size={16} />
                            <span>{t('common.buttons.edit')}</span>
                        </Link>
                    )}
                    {canUpdate && canDelete && (
                        <div className="w-px bg-[var(--m-border)]" />
                    )}
                    {canDelete && (
                        <Button
                            variant="ghost"
                            onClick={() => onDelete(user.id)}
                            className="flex-1 !rounded-none !h-auto py-3 text-[var(--m-danger)] hover:bg-[var(--m-danger)]/10"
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
    const { users } = usePage<{ users: Paginated<UserEntity> }>().props;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const [viewMode, setViewMode] = useState('grid');
    const [search, setSearch] = useState('');
    const canCreateUsers = can('users-create');
    const canUpdateUsers = can('users-update');
    const canDeleteUsers = can('users-delete');

    const {
        data,
        setData,
        delete: destroy,
    } = useForm({
        selectedUser: [],
    });

    const setSelectedUser = (e) => {
        let items = data.selectedUser;
        if (items.some((id) => id === e.target.value))
            items = items.filter((id) => id !== e.target.value);
        else items.push(e.target.value);
        setData('selectedUser', items);
    };

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route('users.index'), { search });
    };

    const deleteData = async (id) => {
        Swal.fire({
            title: t('users.deleteConfirmTitle'),
            text: t('users.deleteConfirmText'),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: t('users.deleteConfirmYes'),
            cancelButtonText: t('common.buttons.cancel'),
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route('users.destroy', [id]));
                Swal.fire({
                    title: t('users.deleteSuccessTitle'),
                    text: t('users.deleteSuccessText'),
                    icon: 'success',
                    showConfirmButton: false,
                    timer: 1500,
                });
                setData('selectedUser', []);
            }
        });
    };

    return (
        <>
            <Head title={t('users.title')} />

            <PageHeader
                title={t('users.title')}
                description={`${t('users.registeredCount', { count: users.total || users.data?.length || 0 })}`}
                actions={
                    <>
                        {canDeleteUsers && data.selectedUser.length > 0 && (
                            <Button variant="danger" onClick={() => deleteData(data.selectedUser)}>
                                <IconTrash size={18} />
                                {t('common.bulkDelete', { count: data.selectedUser.length })}
                            </Button>
                        )}
                        {canCreateUsers && (
                            <Link href={route('users.create')} className={buttonStyles()}>
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t('users.addUser')}
                            </Link>
                        )}
                    </>
                }
            />

            <div className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <form onSubmit={submitSearch} className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        label={t('users.searchLabel')}
                        placeholder={t('users.searchPlaceholder')}
                    />
                </form>
                <div className="flex items-center gap-2">
                    <IconButton
                        label={t('common.view.grid')}
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        onClick={() => setViewMode('grid')}
                    >
                        <IconLayoutGrid size={20} />
                    </IconButton>
                    <IconButton
                        label={t('common.view.list')}
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        onClick={() => setViewMode('list')}
                    >
                        <IconList size={20} />
                    </IconButton>
                </div>
            </div>

            {users.data.length > 0 ? (
                viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {users.data.map((user) => (
                            <UserCard
                                key={user.id}
                                user={user}
                                isSelected={data.selectedUser.includes(user.id.toString())}
                                onSelect={setSelectedUser}
                                onDelete={deleteData}
                                canUpdate={canUpdateUsers}
                                canDelete={canDeleteUsers}
                            />
                        ))}
                    </div>
                ) : (
                    <Card title="Data Pengguna" bodyClassName="!p-0">
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">
                                        {canDeleteUsers && (
                                            <Checkbox
                                                onChange={(e) => {
                                                    const allUserIds =
                                                        users.data.map((user) => user.id.toString());
                                                    setData(
                                                        'selectedUser',
                                                        e.target.checked ? allUserIds : []
                                                    );
                                                }}
                                                checked={data.selectedUser.length === users.data.length}
                                                aria-label={t('users.selectAllAria')}
                                            />
                                        )}
                                    </Table.Th>
                                    <Table.Th className="w-10">{t('common.labels.no')}</Table.Th>
                                    <Table.Th>{t('users.title')}</Table.Th>
                                    <Table.Th>{t('users.accessGroupTable')}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {users.data.map((user, i) => (
                                    <Table.Tr key={user.id}>
                                        <Table.Td>
                                            {canDeleteUsers && (
                                                <Checkbox
                                                    value={user.id}
                                                    onChange={setSelectedUser}
                                                    checked={data.selectedUser.includes(user.id.toString())}
                                                    aria-label={t('common.a11y.selectName', { name: user.name })}
                                                />
                                            )}
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            {i + 1 + (users.current_page - 1) * users.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[var(--m-accent)] to-[var(--m-accent-text)] text-sm font-bold text-white">
                                                    {user.avatar ? (
                                                        <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                                                    ) : (
                                                        user.name.charAt(0).toUpperCase()
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-[var(--m-text)]">
                                                        {user.name}
                                                    </p>
                                                    <p className="text-xs text-[var(--m-muted)]">
                                                        {user.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-wrap gap-1">
                                                {user.roles.map((role, index) => (
                                                    <span
                                                        key={index}
                                                        className="rounded-full bg-[var(--m-accent)]/10 px-2 py-0.5 text-xs font-medium text-[var(--m-accent-text)]"
                                                    >
                                                        {role.name}
                                                    </span>
                                                ))}
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canUpdateUsers && (
                                                    <Link
                                                        href={route('users.edit', user.id)}
                                                        aria-label={`Edit ${user.name}`}
                                                        className={buttonStyles({ size: 'sm', iconOnly: true, variant: 'secondary' })}
                                                    >
                                                        <IconPencilCog size={16} strokeWidth={1.5} />
                                                    </Link>
                                                )}
                                                {canDeleteUsers && (
                                                    <IconButton
                                                        label={t('common.a11y.deleteName', { name: user.name })}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => deleteData(user.id)}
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
                )
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t('users.emptyTitle')}
                    description={t('users.emptyDescription')}
                    action={
                        canCreateUsers && (
                            <Link href={route('users.create')} className={buttonStyles()}>
                                <IconCirclePlus size={18} />{t('users.addUser')}
                            </Link>
                        )
                    }
                />
            )}

            {users.last_page !== 1 && <Pagination links={users.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
