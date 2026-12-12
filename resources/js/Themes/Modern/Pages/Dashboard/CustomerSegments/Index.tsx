import { useState } from "react";
import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Themes/Modern/Components/UI/Button";
import Badge from "@/Themes/Modern/Components/UI/Badge";
import Card from "@/Themes/Modern/Components/UI/Card";
import ConfirmDialog from "@/Themes/Modern/Components/UI/ConfirmDialog";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import { Field } from "@/Themes/Modern/Components/UI/Field";
import SearchInput from "@/Themes/Modern/Components/UI/SearchInput";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import Pagination from "@/Themes/Modern/Components/UI/Pagination";
import Select from "@/Themes/Modern/Components/UI/Select";
import Table from "@/Themes/Modern/Components/UI/Table";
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
                                    className: "shadow-lg shadow-[var(--m-accent)]/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("segments.createSegment")}
                            </Link>
                        )
                    }
                />

                <Card bodyClassName="p-4" className="mb-4">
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
                </Card>
                <Card title={t("segments.listTitle")} bodyClassName="p-0">
                    <div className="overflow-x-auto">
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
                                                    className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent)]"
                                                >
                                                    {segment.name}
                                                </Link>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {segment.description || segment.slug}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>
                                                <Badge tone="neutral">{segment.type}</Badge>
                                            </Table.Td>
                                            <Table.Td>{segment.memberships_count}</Table.Td>
                                            <Table.Td>
                                                <Badge tone={segment.is_active ? "success" : "neutral"}>
                                                    {segment.is_active ? t("common.labels.active") : t("common.labels.inactive")}
                                                </Badge>
                                            </Table.Td>
                                            <Table.Td className="text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {can("customer-segments-update") && (
                                                        <Link
                                                            href={route("customer-segments.edit", segment.id)}
                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--m-warning)]/30 bg-[var(--m-warning)]/10 text-[var(--m-warning)] hover:bg-[var(--m-warning)]/20"
                                                        >
                                                            <IconPencil size={16} />
                                                        </Link>
                                                    )}
                                                    {can("customer-segments-delete") && (
                                                        <IconButton
                                                            label={t("common.a11y.deleteName", { name: segment.name })}
                                                            variant="secondary"
                                                            onClick={() => setConfirming(segment)}
                                                            className="border-[var(--m-danger)]/30 bg-[var(--m-danger)]/10 text-[var(--m-danger)] hover:bg-[var(--m-danger)]/20"
                                                        >
                                                            <IconTrash size={16} />
                                                        </IconButton>
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Tbody>
                                        <Table.Tr>
                                            <Table.Td colSpan={5}>
                                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                                    <EmptyState icon={IconUsersGroup} title={t("segments.empty")} />
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    </Table.Tbody>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {segments.last_page > 1 && <Pagination links={segments.links} perPage={segments.per_page} />}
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
