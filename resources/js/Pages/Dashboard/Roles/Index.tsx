import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import type { RoleEntity, NamedEntity, Paginated } from "@/Types";
import Button from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import Field from "@/Components/UI/Field";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Select from "@/Components/UI/Select";
import Modal from "@/Components/UI/Modal";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Pagination from "@/Components/App/Pagination";
import PageHeader from "@/Components/UI/PageHeader";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconDatabaseOff,
    IconCirclePlus,
    IconTrash,
    IconUserShield,
    IconPencilCog,
    IconPencilCheck,
    IconShield,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

// Role Card Component
function RoleCard({ role, onEdit, onDelete, canUpdate, canDelete }) {
    const { t } = useTranslation();
    return (
        <Card
            className="flex h-full flex-col overflow-hidden hover:shadow-lg transition-all dark:border-slate-800 dark:bg-slate-900"
            bodyClassName="!p-0"
        >
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white">
                        <IconUserShield size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 capitalize">
                            {role.name}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {role.permissions.length} hak akses
                        </p>
                    </div>
                </div>
            </div>

            {/* Permissions */}
            <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-800/50">
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto scrollbar-thin">
                    {role.permissions.slice(0, 8).map((permission, index) => (
                        <span
                            key={index}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-accent-100 dark:bg-accent-900/50 text-accent-700 dark:text-accent-400"
                        >
                            <IconShield size={10} />
                            {permission.name}
                        </span>
                    ))}
                    {role.permissions.length > 8 && (
                        <span className="px-2 py-0.5 text-xs font-medium text-slate-500">
                            +{role.permissions.length - 8} lainnya
                        </span>
                    )}
                </div>
            </div>

            {/* Actions */}
            {(canUpdate || canDelete) && (
                <div className="flex border-t border-slate-100 dark:border-slate-800">
                    {canUpdate && (
                        <Button
                            variant="ghost"
                            onClick={onEdit}
                            className="flex-1 !h-auto !rounded-none py-3 text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-950/50"
                        >
                            <IconPencilCog size={16} />
                            <span>Edit</span>
                        </Button>
                    )}
                    {canUpdate && canDelete && (
                        <div className="w-px bg-slate-100 dark:bg-slate-800" />
                    )}
                    {canDelete && (
                        <Button
                            variant="ghost"
                            onClick={onDelete}
                            className="flex-1 !h-auto !rounded-none py-3 text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/50"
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
    const { roles, permissions, errors } = usePage<{
        roles: Paginated<RoleEntity>;
        permissions: NamedEntity[];
        errors: Record<string, string>;
    }>().props;
    const { can } = useAuthorization();
    const { t } = useTranslation();
    const canCreateRoles = can("roles-create");
    const canUpdateRoles = can("roles-update");
    const canDeleteRoles = can("roles-delete");
    const [confirmingRole, setConfirmingRole] = useState(null);
    const [search, setSearch] = useState("");

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route("roles.index"), { search });
    };

    const {
        data,
        setData,
        transform,
        post,
        delete: destroy,
    } = useForm({
        id: "",
        name: "",
        selectedPermission: [],
        isUpdate: false,
        isOpen: false,
    });

    const setSelectedPermission = (value) =>
        setData("selectedPermission", value);

    transform((data) => ({
        ...data,
        selectedPermission: data.selectedPermission.map(
            (permission) => permission.id
        ),
        _method: data.isUpdate === true ? "put" : "post",
    }));

    const saveRole = async (e) => {
        e.preventDefault();
        post(route("roles.store"), {
            onSuccess: () =>
                setData({ selectedPermission: [], name: "", isOpen: false }),
        });
    };

    const updateRole = async (e) => {
        e.preventDefault();
        post(route("roles.update", data.id), {
            onSuccess: () =>
                setData({
                    id: "",
                    name: "",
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
        destroy(route("roles.destroy", confirmingRole), {
            onFinish: () => setConfirmingRole(null),
        });
    };

    return (
        <>
            <Head title="Akses Group" />

            {/* Header */}
            <PageHeader
                className="mb-6"
                title="Akses Group"
                description={`${roles.total || roles.data?.length || 0} group terdaftar`}
                actions={
                    canCreateRoles && (
                        <Button
                            className="shadow-lg shadow-primary-500/30"
                            onClick={() => setData("isOpen", true)}
                        >
                            <IconCirclePlus size={18} strokeWidth={1.5} />
                            Tambah Group
                        </Button>
                    )
                }
            />

            {/* Search */}
            <form onSubmit={submitSearch} className="mb-4 w-full sm:w-80">
                <SearchInput
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    label="Cari akses group"
                    placeholder="Cari akses group..."
                />
            </form>

            {/* Modal */}
            <Modal
                open={data.isOpen}
                onClose={() =>
                    setData({
                        isOpen: false,
                        id: "",
                        name: "",
                        selectedPermission: [],
                        isUpdate: false,
                    })
                }
                title={
                    <span className="flex items-center gap-2">
                        <IconUserShield size={20} strokeWidth={1.5} />
                        {data.isUpdate ? "Ubah Akses Group" : "Tambah Akses Group"}
                    </span>
                }
                size="2xl"
            >
                <form onSubmit={data.isUpdate ? updateRole : saveRole}>
                    <div className="mb-4">
                        <Field label="Nama group" error={errors.name} required>
                            <Input
                                type="text"
                                placeholder="Masukan nama group"
                                value={data.name}
                                onChange={(e) => setData("name", e.target.value)}
                            />
                        </Field>
                    </div>
                    <div className="mb-4">
                        <Field label="Pilih hak akses" error={errors.selectedPermission}>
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
                    <Button type="submit" fullWidth>
                        <IconPencilCheck size={18} />
                        {t("common.buttons.save")}
                    </Button>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmingRole)}
                onClose={() => setConfirmingRole(null)}
                onConfirm={confirmDeleteRole}
                title="Hapus Role"
                description="Hapus role ini?"
            />

            {/* Content */}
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
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff
                            size={32}
                            className="text-slate-400"
                            strokeWidth={1.5}
                        />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        Belum Ada Group
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Tambahkan group akses pertama.
                    </p>
                    <Button onClick={() => setData("isOpen", true)}>
                        <IconCirclePlus size={18} />
                        Tambah Group
                    </Button>
                </div>
            )}

            {roles.last_page !== 1 && <Pagination links={roles.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
