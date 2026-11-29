import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import SearchInput from "@/Components/UI/SearchInput";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import {
    IconCirclePlus,
    IconDatabaseOff,
    IconPencilCog,
    IconTrash,
    IconLayoutGrid,
    IconList,
    IconCategory,
} from "@tabler/icons-react";

// Category Card for Grid View
function CategoryCard({ category, canUpdate, canDelete, onDelete }) {
    return (
        <div className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
            {/* Category Image */}
            <div className="relative aspect-[3/2] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {category.image ? (
                    <img
                        src={category.image}
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <IconCategory
                            size={48}
                            className="text-slate-300 dark:text-slate-600"
                            strokeWidth={1}
                        />
                    </div>
                )}

                {/* Action Buttons Overlay */}
                {(canUpdate || canDelete) && (
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/40 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                        {canUpdate && (
                            <Link
                                href={route("categories.edit", category.id)}
                                aria-label={`Edit ${category.name}`}
                                className={buttonStyles({
                                    size: "sm",
                                    iconOnly: true,
                                    className:
                                        "bg-white text-warning-600 hover:bg-warning-50 shadow-lg",
                                })}
                            >
                                <IconPencilCog size={18} />
                            </Link>
                        )}
                        {canDelete && (
                            <IconButton
                                label={`Hapus ${category.name}`}
                                variant="secondary"
                                size="sm"
                                onClick={() => onDelete(category)}
                                className="bg-white text-danger-600 hover:bg-danger-50 shadow-lg border-0"
                            >
                                <IconTrash size={18} />
                            </IconButton>
                        )}
                    </div>
                )}
            </div>

            {/* Category Info */}
            <div className="p-4">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
                    {category.name}
                </h3>
                {category.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                        {category.description}
                    </p>
                )}
            </div>
        </div>
    );
}

export default function Index({ categories }) {
    const { can } = useAuthorization();
    const [viewMode, setViewMode] = useState("grid");
    const [search, setSearch] = useState("");
    const [confirming, setConfirming] = useState(null);
    const canCreateCategories = can("categories-create");
    const canEditCategories = can("categories-edit");
    const canDeleteCategories = can("categories-delete");

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(route("categories.index"), { search });
    };

    const handleDelete = () => {
        router.delete(route("categories.destroy", confirming.id));
        toast.success("Data berhasil dihapus!");
        setConfirming(null);
    };

    return (
        <>
            <Head title="Kategori" />

            {/* Header */}
            <div className="mb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            Kategori
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {categories.total || categories.data?.length || 0}{" "}
                            kategori terdaftar
                        </p>
                    </div>
                    {canCreateCategories && (
                        <Link
                            href={route("categories.create")}
                            className={buttonStyles({
                                className:
                                    "shadow-lg shadow-primary-500/30",
                            })}
                        >
                            <IconCirclePlus size={18} strokeWidth={1.5} />
                            Tambah Kategori
                        </Link>
                    )}
                </div>
            </div>

            {/* Toolbar */}
            <div className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <form onSubmit={submitSearch} className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        label="Cari kategori"
                        placeholder="Cari kategori..."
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
            {categories.data.length > 0 ? (
                viewMode === "grid" ? (
                    /* Grid View */
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {categories.data.map((category) => (
                            <CategoryCard
                                key={category.id}
                                category={category}
                                canUpdate={canEditCategories}
                                canDelete={canDeleteCategories}
                                onDelete={setConfirming}
                            />
                        ))}
                    </div>
                ) : (
                    /* List View */
                    <Table.Card title={"Data Kategori"}>
                        <Table>
                            <Table.Thead>
                                <tr>
                                    <Table.Th className="w-10">No</Table.Th>
                                    <Table.Th>Kategori</Table.Th>
                                    <Table.Th>Deskripsi</Table.Th>
                                    <Table.Th></Table.Th>
                                </tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {categories.data.map((category, i) => (
                                    <tr
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        key={category.id}
                                    >
                                        <Table.Td className="text-center">
                                            {++i +
                                                (categories.current_page - 1) *
                                                    categories.per_page}
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0">
                                                    {category.image ? (
                                                        <img
                                                            src={category.image}
                                                            alt={category.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <IconCategory
                                                                size={20}
                                                                className="text-slate-400"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {category.name}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                                                {category.description || "-"}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex gap-2">
                                                {canEditCategories && (
                                                    <Link
                                                        href={route(
                                                            "categories.edit",
                                                            category.id
                                                        )}
                                                        aria-label={`Edit ${category.name}`}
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
                                                {canDeleteCategories && (
                                                    <IconButton
                                                        label={`Hapus ${category.name}`}
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() =>
                                                            setConfirming(
                                                                category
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
                        Belum Ada Kategori
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Tambahkan kategori pertama Anda.
                    </p>
                    <Link
                        href={route("categories.create")}
                        className={buttonStyles()}
                    >
                        <IconCirclePlus size={18} />
                        Tambah Kategori
                    </Link>
                </div>
            )}

            {categories.last_page !== 1 && (
                <Pagination links={categories.links} />
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title="Hapus Kategori"
                description={`Hapus kategori "${confirming?.name}"?`}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;