import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import Card from "@/Components/UI/Card";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import EmptyState from "@/Components/UI/EmptyState";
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
import { useTranslation } from "react-i18next";

// Category Card for Grid View
function CategoryCard({ category, canUpdate, canDelete, onDelete }) {
    const { t } = useTranslation();
    return (
        <Card
            className="group overflow-hidden hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 dark:border-slate-800 dark:bg-slate-900"
            bodyClassName="!p-0"
        >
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
                                label={t("common.a11y.deleteName", { name: category.name })}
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
        </Card>
    );
}

export default function Index({ categories }) {
    const { t } = useTranslation();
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
        toast.success(t("common.messages.deletedSuccess"));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("categories.title")} />

            {/* Header */}
            <div className="mb-6">
                <PageHeader
                    title={t("categories.title")}
                    description={t("categories.registeredCount", {
                    count: categories.total || categories.data?.length || 0,
                })}
                    actions={
                        canCreateCategories && (
                            <Link
                                href={route("categories.create")}
                                className={buttonStyles({
                                    className:
                                        "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} strokeWidth={1.5} />{t("categories.addCategory")}</Link>
                        )
                    }
                />
            </div>

            {/* Toolbar */}
            <div className="mb-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <form onSubmit={submitSearch} className="w-full sm:w-80">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        label={t("categories.searchLabel")}
                        placeholder={t("categories.searchPlaceholder")}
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
                    <Table.Card title={t("categories.dataTitle")}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th className="w-10">{t("common.labels.no")}</Table.Th>
                                    <Table.Th>{t("products.category")}</Table.Th>
                                    <Table.Th>{t("common.labels.description")}</Table.Th>
                                    <Table.Th></Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {categories.data.map((category, i) => (
                                    <Table.Tr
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
                                                        label={t("common.a11y.deleteName", { name: category.name })}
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
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                )
            ) : (
                /* Empty State */
                <EmptyState
                    icon={IconDatabaseOff}
                    title={t("categories.emptyTitle")}
                    description={t("categories.emptyDescription")}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                    action={
                        <Link
                            href={route("categories.create")}
                            className={buttonStyles()}
                        >
                            <IconCirclePlus size={18} />{t("categories.addCategory")}</Link>
                    }
                />
            )}

            {categories.last_page !== 1 && (
                <Pagination links={categories.links} />
            )}

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("categories.deleteTitle")}
                description={t("categories.deleteDescription", { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;