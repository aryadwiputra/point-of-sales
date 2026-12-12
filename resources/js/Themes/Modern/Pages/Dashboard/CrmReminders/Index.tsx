import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Card from "@/Themes/Modern/Components/UI/Card";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import { Field } from "@/Themes/Modern/Components/UI/Field";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import Pagination from "@/Themes/Modern/Components/UI/Pagination";
import Select from "@/Themes/Modern/Components/UI/Select";
import Table from "@/Themes/Modern/Components/UI/Table";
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

                <Card bodyClassName="p-4" className="mb-4">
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
                </Card>
                <Card title={t("crmReminders.queueTitle")} bodyClassName="p-0">
                    <div className="overflow-x-auto">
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
                                                <Link href={route("crm-campaigns.show", campaign.id)} className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent)]">
                                                    {campaign.name}
                                                </Link>
                                                <p className="text-xs text-[var(--m-muted)]">{campaign.type}</p>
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
                                                                className="inline-flex items-center gap-2 rounded-lg bg-[var(--m-success)]/10 px-3 py-2 text-xs font-semibold text-[var(--m-success)] hover:bg-[var(--m-success)]/20"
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
                                    <Table.Tbody>
                                        <Table.Tr>
                                            <Table.Td colSpan={4}>
                                                <div className="flex min-h-40 items-center justify-center px-6 py-10 text-center">
                                                    <EmptyState icon={IconBellRinging} title={t("crmReminders.empty")} />
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    </Table.Tbody>
                                )}
                            </Table.Tbody>
                        </Table>
                    </div>
                </Card>

                {campaigns.last_page > 1 && <Pagination links={campaigns.links} perPage={campaigns.per_page} />}
            </div>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
