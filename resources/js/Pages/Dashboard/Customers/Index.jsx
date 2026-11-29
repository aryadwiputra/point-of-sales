import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Input from "@/Components/UI/Input";
import SearchInput from "@/Components/UI/SearchInput";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconPhone,
    IconMapPin,
    IconUpload,
    IconDownload,
} from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";

// Customer Card for Grid View
function CustomerCard({ customer, canUpdate, canDelete, onDelete }) {
    return (
        <div className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
            {/* Avatar & Name */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    {customer.avatar ? (
                        <img
                            src={customer.avatar}
                            alt={customer.name}
                            className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                        />
                    ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-white text-lg font-semibold flex-shrink-0">
                            {customer.name.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div>
                        <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                            <Link
                                href={route("customers.show", customer.id)}
                                className="hover:text-primary-600"
                            >
                                {customer.name}
                            </Link>
                        </h3>
                        <div className="mt-1 flex flex-wrap gap-1">
                            <span className="inline-flex rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-semibold text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">
                                {customer.is_loyalty_member
                                    ? customer.loyalty_tier
                                    : "non-member"}
                            </span>
                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {customer.loyalty_points || 0} poin
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Contact Info */}
            <div className="space-y-2 mb-4">
                {customer.no_telp && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <IconPhone size={16} />
                        <span>{customer.no_telp}</span>
                    </div>
                )}
                {customer.address && (
                    <div className="flex items-start gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <IconMapPin
                            size={16}
                            className="flex-shrink-0 mt-0.5"
                        />
                        <span className="line-clamp-2">{customer.address}</span>
                    </div>
                )}
            </div>

            {/* Actions */}
            {(canUpdate || canDelete) && (
                <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {canUpdate && (
                        <Link
                            href={route("customers.edit", customer.id)}
                            className={buttonStyles({
                                variant: "ghost",
                                className:
                                    "flex-1 gap-1.5 !bg-warning-100 !text-warning-600 hover:!bg-warning-200 dark:!bg-warning-900/50 dark:!text-warning-400",
                            })}
                        >
                            <IconPencilCog size={16} />
                            <span>Edit</span>
                        </Link>
                    )}
                    {canDelete && (
                        <Button
                            variant="secondary"
                            onClick={() => onDelete(customer)}
                            className="flex-1 border-danger-200 bg-danger-50 text-danger-600 hover:bg-danger-100 dark:bg-danger-950/30"
                        >
                            <IconTrash size={16} />
                            <span>Hapus</span>
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}

export default function Index({ customers }) {
    const { can } = useAuthorization();
    const [viewMode, setViewMode] = useState("grid");
    const [search, setSearch] = useState("");
    const [confirming, setConfirming] = useState(null);
    const canCreateCustomers = can("customers-create");
    const canEditCustomers = can("customers-edit");
    const canDeleteCustomers = can("customers-delete");

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route("customers.index"), { search });
    };

    const handleDelete = () => {
        router.delete(route("customers.destroy", confirming.id));
        toast.success("Data berhasil dihapus!");
        setConfirming(null);
    };

    return (
        <>
            <Head title="Pelanggan" />

            {/* Header */}
            <div className="mb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            Pelanggan
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {customers.total || customers.data?.length || 0}{" "}
                            pelanggan terdaftar
                        </p>
                    </div>
                    {canCreateCustomers && (
                        <div className="flex items-center gap-2">
                            <Link
                                href={route("export.customers")}
                                className={buttonStyles({ variant: "secondary" })}
                            >
                                <IconDownload size={18} />
                                Export
                            </Link>
                            <Button
                                variant="secondary"
                                onClick={() =>
                                    document
                                        .getElementById("import-customers-input")
                                        ?.click()
                                }
                            >
                                <IconUpload size={18} />
                                Import
                            </Button>
                            <Input id="import-customers-input" type="file" accept=".xlsx,.xls,.csv" className="hidden" aria-label="Import pelanggan"
                                onChange={function(e) {
                                    const file = e.target.files && e.target.files[0];
                                    if (file) router.post(route("import.customers"), { file });
                                }}
                            />
                            <Link
                                href={route("customers.create")}
                                className={buttonStyles({
                                    className:
                                        "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />
                                Tambah Pelanggan
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {/* Toolbar */}
            <div className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <form onSubmit={submitSearch} className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        label="Cari pelanggan"
                        placeholder="Cari pelanggan..."
                    />
                </form>
                <div className="flex items-center gap-2">
                    <IconButton
                        label="Grid View"
                        variant={viewMode === "grid" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("grid")}
                    >
                        <IconLayoutGrid size={20} />
                    </IconButton>
                    <IconButton
                        label="List View"
                        variant={viewMode === "list" ? "secondary" : "ghost"}
                        onClick={() => setViewMode("list")}
                    >
                        <IconList size={20} />
                    </IconButton>
                </div>
            </div>

            {/* Content */}
            {customers.data.length > 0 ? (
                viewMode === "grid" ? (
                    /* Grid View */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {customers.data.map((customer) => (
                            <CustomerCard
                                key={customer.id}
                                customer={customer}
                                canUpdate={canEditCustomers}
                                canDelete={canDeleteCustomers}
                                onDelete={setConfirming}
                            />
                        ))}
                    </div>
                ) : (
                    /* List View */
                    <Table.Card title={"Data Pelanggan"}>
                        <Table>
                            <Table.Thead>
                                <tr>
                                    <Table.Th className="w-10">No</Table.Th>
                                    <Table.Th>Pelanggan</Table.Th>
                                    <Table.Th>Loyalty</Table.Th>
                                    <Table.Th>No. Telepon</Table.Th>
                                    <Table.Th>Alamat</Table.Th>
                                    <Table.Th></Table.Th>
                                </tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {customers.data.map((customer, i) => (
                                    <tr
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        key={customer.id}
                                    >
                                        <Table.Td className="text-center">
                                            {++i +
                                                (customers.current_page - 1) *
                                                    customers.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                {customer.avatar ? (
                                                    <img
                                                        src={customer.avatar}
                                                        alt={customer.name}
                                                        className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                                                        {customer.name
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                )}
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    <Link
                                                        href={route(
                                                            "customers.show",
                                                            customer.id
                                                        )}
                                                        className="hover:text-primary-600"
                                                    >
                                                        {customer.name}
                                                    </Link>
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-col">
                                                <span className="text-xs font-semibold text-primary-600 dark:text-primary-300">
                                                    {customer.is_loyalty_member
                                                        ? customer.loyalty_tier
                                                        : "non-member"}
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {customer.loyalty_points ||
                                                        0}{" "}
                                                    poin
                                                </span>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                                {customer.no_telp || "-"}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-1">
                                                {customer.address || "-"}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canEditCustomers && (
                                                    <Link
                                                        href={route(
                                                            "customers.edit",
                                                            customer.id
                                                        )}
                                                        aria-label={`Edit ${customer.name}`}
                                                        className={buttonStyles({
                                                            size: "sm",
                                                            iconOnly: true,
                                                            variant:
                                                                "secondary",
                                                            className:
                                                                "border-warning-200 text-warning-600 hover:bg-warning-50",
                                                        })}
                                                    >
                                                        <IconPencilCog size={16} />
                                                    </Link>
                                                )}
                                                {canDeleteCustomers && (
                                                    <IconButton
                                                        label={`Hapus ${customer.name}`}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() =>
                                                            setConfirming(
                                                                customer
                                                            )
                                                        }
                                                        className="border-danger-200 text-danger-600 hover:bg-danger-50"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                )
            ) : (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff
                            size={32}
                            className="text-slate-400"
                            strokeWidth={1.5}
                        />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        Belum Ada Pelanggan
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Tambahkan pelanggan pertama Anda.
                    </p>
                    <Link
                        href={route("customers.create")}
                        className={buttonStyles()}
                    >
                        <IconCirclePlus size={18} />
                        Tambah Pelanggan
                    </Link>
                </div>
            )}

            {customers.last_page !== 1 && (
                <Pagination links={customers.links} />
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title="Hapus Pelanggan"
                description={`Hapus pelanggan "${confirming?.name}"?`}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;