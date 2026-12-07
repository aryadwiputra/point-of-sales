import DashboardLayout from "@/Layouts/DashboardLayout";
import { useState } from "react";
import { Head, useForm, usePage, Link, router } from "@inertiajs/react";
import type { UserEntity, Paginated } from "@/Types";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import Checkbox from "@/Components/UI/Checkbox";
import PageHeader from "@/Components/UI/PageHeader";
import SearchInput from "@/Components/UI/SearchInput";
import Table from "@/Components/UI/Table";
import EmptyState from "@/Components/UI/EmptyState";
import Pagination from "@/Components/App/Pagination";
import { useAuthorization } from "@/Utils/authorization";
import Swal from "sweetalert2";
import {
    IconDatabaseOff,
    IconCirclePlus,
    IconTrash,
    IconPencilCog,
    IconShield,
    IconMail,
    IconLayoutGrid,
    IconList,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

// User Card for Grid View
function UserCard({
    user,
    isSelected,
    onSelect,
    onDelete,
    canUpdate,
    canDelete,
}) {
    const { t } = useTranslation();
    const avatarUrl = user.avatar;
    const initial =
        user.name?.charAt(0)?.toUpperCase() ||
        user.email?.charAt(0)?.toUpperCase() ||
        "?";

    return (
        <Card
            className={`group !border-2 overflow-hidden hover:shadow-lg hover:border-primary-300 dark:hover:border-primary-700 transition-all duration-200 dark:bg-slate-900 ${
                isSelected
                    ? "!border-primary-500 dark:!border-primary-600"
                    : "dark:!border-slate-800"
            }`}
            bodyClassName="!p-0"
        >
            {/* Header with checkbox */}
            <div className="p-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-lg font-bold overflow-hidden">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={user.name}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            initial
                        )}
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                            {user.name}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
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
                        aria-label={t("common.a11y.selectName", { name: user.name })}
                    />
                )}
            </div>

            {/* Roles */}
            <div className="px-4 pb-3">
                <div className="flex flex-wrap gap-1.5">
                    {user.roles.map((role, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-accent-100 dark:bg-accent-900/50 text-accent-700 dark:text-accent-400"
                        >
                            <IconShield size={12} />
                            {role.name}
                        </span>
                    ))}
                </div>
            </div>

            {/* Actions */}
            {(canUpdate || canDelete) && (
                <div className="flex border-t border-slate-100 dark:border-slate-800">
                    {canUpdate && (
                        <Link
                            href={route("users.edit", user.id)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-950/50 text-sm font-medium transition-colors"
                        >
                            <IconPencilCog size={16} />
                            <span>{t("common.buttons.edit")}</span>
                        </Link>
                    )}
                    {canUpdate && canDelete && (
                        <div className="w-px bg-slate-100 dark:bg-slate-800" />
                    )}
                    {canDelete && (
                        <Button
                            variant="ghost"
                            onClick={() => onDelete(user.id)}
                            className="flex-1 !rounded-none !h-auto py-3 text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/50"
                        >
                            <IconTrash size={16} />
                            <span>{t("common.buttons.delete")}</span>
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
    const [viewMode, setViewMode] = useState("grid");
    const [search, setSearch] = useState("");
    const canCreateUsers = can("users-create");
    const canUpdateUsers = can("users-update");
    const canDeleteUsers = can("users-delete");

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
        setData("selectedUser", items);
    };

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route("users.index"), { search });
    };

    const deleteData = async (id) => {
        Swal.fire({
            title: t("users.deleteConfirmTitle"),
            text: t("users.deleteConfirmText"),
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#ef4444",
            cancelButtonColor: "#64748b",
            confirmButtonText: t("users.deleteConfirmYes"),
            cancelButtonText: t("common.buttons.cancel"),
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route("users.destroy", [id]));
                Swal.fire({
                    title: t("users.deleteSuccessTitle"),
                    text: t("users.deleteSuccessText"),
                    icon: "success",
                    showConfirmButton: false,
                    timer: 1500,
                });
                setData("selectedUser", []);
            }
        });
    };

    return (
        <>
            <Head title={t("users.title")} />

            <PageHeader
                className="mb-6"
                title={t("users.title")}
                description={`${t("users.registeredCount", { count: users.total || users.data?.length || 0 })}`}
                actions={
                    <>
                        {canDeleteUsers && data.selectedUser.length > 0 && (
                            <Button
                                variant="danger"
                                onClick={() =>
                                    deleteData(data.selectedUser)
                                }
                            >
                                <IconTrash size={18} />
                                {t("common.bulkDelete", { count: data.selectedUser.length })}
                            </Button>
                        )}
                        {canCreateUsers && (
                            <Link
                                href={route("users.create")}
                                className={buttonStyles({
                                    className:
                                        "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t("users.addUser")}</Link>
                        )}
                    </>
                }
            />

            {/* Toolbar */}
            <div className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <form onSubmit={submitSearch} className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        label={t("users.searchLabel")}
                        placeholder={t("users.searchPlaceholder")}
                    />
                </form>
                <div className="flex items-center gap-2">
                    <IconButton
                        label={t("common.view.grid")}
                        variant={viewMode === "grid" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("grid")}
                    >
                        <IconLayoutGrid size={20} />
                    </IconButton>
                    <IconButton
                        label={t("common.view.list")}
                        variant={viewMode === "list" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("list")}
                    >
                        <IconList size={20} />
                    </IconButton>
                </div>
            </div>

            {/* Content */}
            {users.data.length > 0 ? (
                viewMode === "grid" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {users.data.map((user) => (
                            <UserCard
                                key={user.id}
                                user={user}
                                isSelected={data.selectedUser.includes(
                                    user.id.toString()
                                )}
                                onSelect={setSelectedUser}
                                onDelete={deleteData}
                                canUpdate={canUpdateUsers}
                                canDelete={canDeleteUsers}
                            />
                        ))}
                    </div>
                ) : (
                    <Table.Card title={"Data Pengguna"}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className={"w-10"}>
                                        {canDeleteUsers && (
                                            <Checkbox
                                                onChange={(e) => {
                                                    const allUserIds =
                                                        users.data.map((user) =>
                                                            user.id.toString()
                                                        );
                                                    setData(
                                                        "selectedUser",
                                                        e.target.checked
                                                            ? allUserIds
                                                            : []
                                                    );
                                                }}
                                                checked={
                                                    data.selectedUser.length ===
                                                    users.data.length
                                                }
                                                aria-label={t("users.selectAllAria")}
                                            />
                                        )}
                                    </Table.Th>
                                    <Table.Th className={"w-10"}>{t("common.labels.no")}</Table.Th>
                                    <Table.Th>{t("users.title")}</Table.Th>
                                    <Table.Th>{t("users.accessGroupTable")}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {users.data.map((user, i) => (
                                    <Table.Tr
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        key={user.id}
                                    >
                                        <Table.Td>
                                            {canDeleteUsers && (
                                                <Checkbox
                                                    value={user.id}
                                                    onChange={setSelectedUser}
                                                    checked={data.selectedUser.includes(
                                                        user.id.toString()
                                                    )}
                                                    aria-label={t("common.a11y.selectName", { name: user.name })}
                                                />
                                            )}
                                        </Table.Td>
                                        <Table.Td className={"text-center"}>
                                            {++i +
                                                (users.current_page - 1) *
                                                    users.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden">
                                                    {user.avatar ? (
                                                        <img
                                                            src={user.avatar}
                                                            alt={user.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        user.name
                                                            .charAt(0)
                                                            .toUpperCase()
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                        {user.name}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {user.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-wrap gap-1">
                                                {user.roles.map(
                                                    (role, index) => (
                                                        <span
                                                            key={index}
                                                            className="px-2 py-0.5 text-xs font-medium bg-accent-100 dark:bg-accent-900/50 text-accent-700 dark:text-accent-400 rounded-full"
                                                        >
                                                            {role.name}
                                                        </span>
                                                    )
                                                )}
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canUpdateUsers && (
                                                    <Link
                                                        href={route(
                                                            "users.edit",
                                                            user.id
                                                        )}
                                                        aria-label={`Edit ${user.name}`}
                                                        className={buttonStyles(
                                                            {
                                                                size: "sm",
                                                                iconOnly: true,
                                                                variant:
                                                                    "secondary",
                                                                className:
                                                                    "border-warning-200 text-warning-600 hover:bg-warning-50",
                                                            }
                                                        )}
                                                    >
                                                        <IconPencilCog
                                                            size={16}
                                                            strokeWidth={1.5}
                                                        />
                                                    </Link>
                                                )}
                                                {canDeleteUsers && (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: user.name })}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() =>
                                                            deleteData(user.id)
                                                        }
                                                        className="border-danger-200 text-danger-600 hover:bg-danger-50"
                                                    >
                                                        <IconTrash
                                                            size={16}
                                                            strokeWidth={1.5}
                                                        />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                )
            ) : (
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t("users.emptyTitle")}
                    description={t("users.emptyDescription")}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                    action={
                        canCreateUsers && (
                            <Link
                                href={route("users.create")}
                                className={buttonStyles()}
                            >
                                <IconCirclePlus size={18} />{t("users.addUser")}</Link>
                        )
                    }
                />
            )}

            {users.last_page !== 1 && <Pagination links={users.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;