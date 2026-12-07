import { useMemo } from "react";
import { Head, Link, router } from "@inertiajs/react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import PageHeader from "@/Components/UI/PageHeader";
import Field from "@/Components/UI/Field";
import DateInput from "@/Components/UI/DateInput";
import SearchInput from "@/Components/UI/SearchInput";
import Table from "@/Components/UI/Table";
import Pagination from "@/Components/App/Pagination";
import Select from "@/Components/UI/Select";
import { IconEye } from "@tabler/icons-react";
import { formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Index({
    auditLogs,
    filters,
    users = [],
    modules = [],
    events = [],
}) {
    const { t } = useTranslation();
    const currentFilters = useMemo(
        () => ({
            user_id: filters?.user_id || "",
            module: filters?.module || "",
            event: filters?.event || "",
            date_from: filters?.date_from || "",
            date_to: filters?.date_to || "",
            search: filters?.search || "",
        }),
        [filters]
    );

    const updateFilters = (nextFilters) => {
        router.get(route("audit-logs.index"), nextFilters, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title={t("auditLogs.pageTitle")} />

            <PageHeader
                className="mb-6"
                title={t("auditLogs.pageTitle")}
                description={t("auditLogs.subtitle")}
            />

            <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-3">
                <Field label={t("auditLogs.actor")}>
                    <Select
                        value={currentFilters.user_id}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                user_id: event.target.value,
                            })
                        }
                        className="h-11"
                    >
                        <option value="">{t("auditLogs.allActors")}</option>
                        {users.map((user) => (
                            <option key={user.id} value={user.id}>
                                {user.name}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("auditLogs.module")}>
                    <Select
                        value={currentFilters.module}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                module: event.target.value,
                            })
                        }
                        className="h-11"
                    >
                        <option value="">{t("auditLogs.allModules")}</option>
                        {modules.map((module) => (
                            <option key={module} value={module}>
                                {module}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("auditLogs.event")}>
                    <Select
                        value={currentFilters.event}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                event: event.target.value,
                            })
                        }
                        className="h-11"
                    >
                        <option value="">{t("auditLogs.allEvents")}</option>
                        {events.map((eventName) => (
                            <option key={eventName} value={eventName}>
                                {eventName}
                            </option>
                        ))}
                    </Select>
                </Field>

                <Field label={t("cashierShifts.fromDate")}>
                    <DateInput
                        value={currentFilters.date_from}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                date_from: event.target.value,
                            })
                        }
                        className="h-11"
                    />
                </Field>

                <Field label={t("cashierShifts.toDate")}>
                    <DateInput
                        value={currentFilters.date_to}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                date_to: event.target.value,
                            })
                        }
                        className="h-11"
                    />
                </Field>

                <Field label={t("auditLogs.search")}>
                    <SearchInput
                        value={currentFilters.search}
                        onChange={(event) =>
                            updateFilters({
                                ...currentFilters,
                                search: event.target.value,
                            })
                        }
                        label={t("auditLogs.searchPlaceholder")}
                        placeholder={t("auditLogs.searchTarget")}
                        className="h-11"
                    />
                </Field>
            </div>

            <Table.Card title={t("auditLogs.historyTitle")}>
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{t("auditLogs.time")}</Table.Th>
                            <Table.Th>{t("auditLogs.actor")}</Table.Th>
                            <Table.Th>{t("auditLogs.module")}</Table.Th>
                            <Table.Th>{t("auditLogs.event")}</Table.Th>
                            <Table.Th>{t("auditLogs.target")}</Table.Th>
                            <Table.Th>{t("auditLogs.description")}</Table.Th>
                            <Table.Th className="w-20 text-center">{t("common.labels.action")}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {auditLogs.data.length > 0 ? (
                            auditLogs.data.map((log) => (
                                <Table.Tr
                                    key={log.id}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <Table.Td>{formatDateTime(log.created_at, { dateStyle: "medium", timeStyle: "short" })}</Table.Td>
                                    <Table.Td>
                                        <div>
                                            <p className="font-medium text-slate-800 dark:text-slate-200">
                                                {log.user?.name || t("auditLogs.system")}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {log.user?.email || "-"}
                                            </p>
                                        </div>
                                    </Table.Td>
                                    <Table.Td>{log.module}</Table.Td>
                                    <Table.Td>
                                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            {log.event}
                                        </span>
                                    </Table.Td>
                                    <Table.Td>{log.target_label || "-"}</Table.Td>
                                    <Table.Td>{log.description}</Table.Td>
                                    <Table.Td className="text-center">
                                        <Link
                                            href={route("audit-logs.show", log.id)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                        >
                                            <IconEye size={14} />{t("auditLogs.detail")}</Link>
                                    </Table.Td>
                                </Table.Tr>
                            ))
                        ) : (
                            <Table.Empty
                                colSpan={7}
                                message={t("auditLogs.empty")}
                            />
                        )}
                    </Table.Tbody>
                </Table>
            </Table.Card>

            {auditLogs.last_page > 1 && <Pagination links={auditLogs.links} />}
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
