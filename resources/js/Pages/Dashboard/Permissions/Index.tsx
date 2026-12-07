import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router, usePage } from "@inertiajs/react";
import type { NamedEntity, Paginated } from "@/Types";
import { IconDatabaseOff, IconShield } from "@tabler/icons-react";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import { useTranslation } from "react-i18next";

export default function Index() {
    const { t } = useTranslation();
    const { permissions } = usePage<{ permissions: Paginated<NamedEntity> }>().props;
    const [search, setSearch] = useState("");

    const submitSearch = (event) => {
        event.preventDefault();
        router.get(route("permissions.index"), { search });
    };

    return (
        <>
            <Head title={t("permissions.title")} />

            {/* Header */}
            <div className="mb-6">
                <PageHeader
                    title={t("permissions.title")}
                    description={`${permissions.total || permissions.data?.length || 0} hak akses terdaftar`}
                />
            </div>

            {/* Search */}
            <form onSubmit={submitSearch} className="mb-4 w-full sm:w-80">
                <SearchInput
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    label={t("permissions.search")}
                    placeholder={t("permissions.searchPlaceholder")}
                />
            </form>

            {/* Permissions Grid */}
            {permissions.data.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {permissions.data.map((permission, i) => (
                        <div
                            key={permission.id || i}
                            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all"
                        >
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center">
                                    <IconShield
                                        size={16}
                                        className="text-primary-600 dark:text-primary-400"
                                    />
                                </div>
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                    {permission.name}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff
                            size={32}
                            className="text-slate-400"
                            strokeWidth={1.5}
                        />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">{t("permissions.emptyTitle")}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t("permissions.notFound")}</p>
                </div>
            )}

            {permissions.last_page !== 1 && (
                <Pagination links={permissions.links} />
            )}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
