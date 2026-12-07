import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Pagination from "@/Components/App/Pagination";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import Field from "@/Components/UI/Field";
import { IconBellRinging, IconBrandWhatsapp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export default function Index({ campaigns, filters }) {
    const { t } = useTranslation();
    const handleFilterChange = (key, value) => {
        router.get(route("crm-reminders.index"), { ...filters, [key]: value }, { preserveState: true, replace: true });
    };

    return (
        <>
            <Head title={t("crmReminders.pageTitle")} />
            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("crmReminders.pageTitle")}
                    description={t("crmReminders.subtitle")}
                />

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <Field label={t("crmReminders.type")} className="w-full md:w-48">
                            <Select
                                value={filters.type || ""}
                                onChange={(event) => handleFilterChange("type", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allTypes")}</option>
                                <option value="promo_broadcast">{t("crmReminders.promoBroadcast")}</option>
                                <option value="invoice_share">{t("crmReminders.invoiceShare")}</option>
                                <option value="due_date_reminder">{t("crmReminders.dueDateReminder")}</option>
                                <option value="repeat_order_reminder">{t("crmReminders.repeatOrderReminder")}</option>
                            </Select>
                        </Field>
                        <Field label={t("common.labels.status")} className="w-full md:w-48">
                            <Select
                                value={filters.status || ""}
                                onChange={(event) => handleFilterChange("status", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allStatus")}</option>
                                <option value="draft">{t("status.draft")}</option>
                                <option value="ready">{t("crmReminders.statusReady")}</option>
                                <option value="processed">{t("crmReminders.statusProcessed")}</option>
                                <option value="cancelled">{t("crmReminders.statusCancelled")}</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title={t("crmReminders.queueTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("crmReminders.campaign")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th>{t("crmReminders.target")}</Table.Th>
                                <Table.Th>{t("crmReminders.quickActions")}</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {campaigns.data.length > 0 ? (
                                campaigns.data.map((campaign) => (
                                    <Table.Tr key={campaign.id}>
                                        <Table.Td>
                                            <Link href={route("crm-campaigns.show", campaign.id)} className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100">
                                                {campaign.name}
                                            </Link>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{campaign.type}</p>
                                        </Table.Td>
                                        <Table.Td>{campaign.status}</Table.Td>
                                        <Table.Td>{campaign.logs?.length || 0} target</Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-wrap gap-2">
                                                {campaign.logs?.slice(0, 2).map((log) =>
                                                    log.payload?.whatsapp_url ? (
                                                        <a
                                                            key={log.id}
                                                            href={log.payload.whatsapp_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-xs font-semibold text-success-700 hover:bg-success-100 dark:bg-success-900/30 dark:text-success-300"
                                                        >
                                                            <IconBrandWhatsapp size={14} />
                                                            {log.customer?.name || "WhatsApp"}
                                                        </a>
                                                    ) : null
                                                )}
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))
                            ) : (
                                <Table.Empty colSpan={4} message={t("crmReminders.empty")}>
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconBellRinging size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {campaigns.last_page > 1 && <Pagination links={campaigns.links} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
