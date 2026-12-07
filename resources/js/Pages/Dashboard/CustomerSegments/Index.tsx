import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Field from "@/Components/UI/Field";
import SearchInput from "@/Components/UI/SearchInput";
import PageHeader from "@/Components/UI/PageHeader";
import Pagination from "@/Components/App/Pagination";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import { IconCirclePlus, IconPencil, IconTrash, IconUsersGroup } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

export default function Index({ segments, filters }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const handleFilterChange = (key, value) => {
        router.get(route("customer-segments.index"), { ...filters, [key]: value }, { preserveState: true, replace: true });
    };

    const handleDelete = () => {
        router.delete(route("customer-segments.destroy", confirming.id));
        toast.success(t("common.messages.deletedSuccess"));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("segments.pageTitle")} />

            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("segments.pageTitle")}
                    description={t("segments.description")}
                    actions={
                        can("customer-segments-create") && (
                            <Link
                                href={route("customer-segments.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("segments.createSegment")}</Link>
                        )
                    }
                />

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="w-full md:max-w-md">
                            <SearchInput
                                value={filters.search || ""}
                                onChange={(event) => handleFilterChange("search", event.target.value)}
                                label={t("segments.searchLabel")}
                                placeholder={t("segments.searchPlaceholder")}
                                inputClassName="h-11"
                            />
                        </div>
                        <Field label={t("common.labels.type")} className="w-full md:w-48">
                            <Select
                                value={filters.type || ""}
                                onChange={(event) => handleFilterChange("type", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allTypes")}</option>
                                <option value="manual">{t("segments.typeManual")}</option>
                                <option value="auto">{t("segments.typeAutoShort")}</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title={t("segments.listTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("common.labels.segment")}</Table.Th>
                                <Table.Th>{t("common.labels.type")}</Table.Th>
                                <Table.Th>{t("segments.members")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th className="w-36 text-center">{t("common.labels.action")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {segments.data.length > 0 ? (
                                segments.data.map((segment) => (
                                    <Table.Tr key={segment.id}>
                                        <Table.Td>
                                            <Link
                                                href={route("customer-segments.show", segment.id)}
                                                className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100"
                                            >
                                                {segment.name}
                                            </Link>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {segment.description || segment.slug}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                {segment.type}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>{segment.memberships_count}</Table.Td>
                                        <Table.Td>
                                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${segment.is_active ? "bg-success-100 text-success-700 dark:bg-success-950/30 dark:text-success-400" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
                                                {segment.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                            </span>
                                        </Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("customer-segments-update") && (
                                                    <Link
                                                        href={route("customer-segments.edit", segment.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-warning-200 bg-warning-50 text-warning-600 hover:bg-warning-100 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300"
                                                    >
                                                        <IconPencil size={16} />
                                                    </Link>
                                                )}
                                                {can("customer-segments-delete") && (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: segment.name })}
                                                        variant="secondary"
                                                        onClick={() => setConfirming(segment)}
                                                        className="border-danger-200 bg-danger-50 text-danger-600 hover:bg-danger-100 dark:border-danger-800 dark:bg-danger-950/30 dark:text-danger-300"
                                                    >
                                                        <IconTrash size={16} />
                                                    </IconButton>
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={5} message={t("segments.empty")}>
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconUsersGroup size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {segments.last_page > 1 && <Pagination links={segments.links} />}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("segments.deleteTitle")}
                description={t("segments.deleteDescription", { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
