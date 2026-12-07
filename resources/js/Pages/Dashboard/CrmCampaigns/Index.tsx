import { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import { IconButton, buttonStyles } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Pagination from "@/Components/App/Pagination";
import PageHeader from "@/Components/UI/PageHeader";
import Table from "@/Components/UI/Table";
import Select from "@/Components/UI/Select";
import Field from "@/Components/UI/Field";
import { IconBroadcast, IconCirclePlus, IconPencil, IconTrash } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import toast from "react-hot-toast";
import Badge from "@/Components/UI/Badge";
import { crmCampaignStatus, statusMeta } from "@/Utils/status";
import { useTranslation } from "react-i18next";

export default function Index({ campaigns, filters }) {
    const { t } = useTranslation();
    const { can } = useAuthorization();
    const [confirming, setConfirming] = useState(null);
    const handleFilterChange = (key, value) => {
        router.get(route("crm-campaigns.index"), { ...filters, [key]: value }, { preserveState: true, replace: true });
    };

    const handleDelete = () => {
        router.delete(route("crm-campaigns.destroy", confirming.id));
        toast.success(t("common.messages.deletedSuccess"));
        setConfirming(null);
    };

    return (
        <>
            <Head title={t("campaigns.pageTitle")} />
            <div className="w-full">
                <PageHeader
                    className="mb-6"
                    title={t("campaigns.pageTitle")}
                    description={t("campaigns.description")}
                    actions={
                        can("crm-campaigns-create") && (
                            <Link
                                href={route("crm-campaigns.create")}
                                className={buttonStyles({
                                    className: "shadow-lg shadow-primary-500/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("campaigns.createCampaign")}</Link>
                        )
                    }
                />

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <Field label={t("common.labels.type")} className="w-full md:w-48">
                            <Select
                                value={filters.type || ""}
                                onChange={(event) => handleFilterChange("type", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allTypes")}</option>
                                <option value="promo_broadcast">{t("campaigns.types.promoBroadcast")}</option>
                                <option value="invoice_share">{t("campaigns.types.invoiceShare")}</option>
                                <option value="due_date_reminder">{t("campaigns.types.dueDate")}</option>
                                <option value="repeat_order_reminder">{t("campaigns.types.repeatOrder")}</option>
                            </Select>
                        </Field>
                        <Field label={t("common.labels.status")} className="w-full md:w-48">
                            <Select
                                value={filters.status || ""}
                                onChange={(event) => handleFilterChange("status", event.target.value)}
                                className="h-11"
                            >
                                <option value="">{t("common.labels.allStatus")}</option>
                                <option value="draft">{t("campaigns.status.draft")}</option>
                                <option value="ready">{t("campaigns.status.ready")}</option>
                                <option value="processed">{t("campaigns.status.processed")}</option>
                                <option value="cancelled">{t("campaigns.status.cancelled")}</option>
                            </Select>
                        </Field>
                    </div>
                </div>

                <Table.Card title={t("campaigns.listTitle")}>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{t("common.labels.campaign")}</Table.Th>
                                <Table.Th>{t("common.labels.type")}</Table.Th>
                                <Table.Th>{t("common.labels.status")}</Table.Th>
                                <Table.Th>{t("campaigns.log")}</Table.Th>
                                <Table.Th className="w-36 text-center">{t("common.labels.action")}</Table.Th>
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
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t("common.labels.createdByWithName", { name: campaign.creator?.name || "-" })}
                                            </p>
                                        </Table.Td>
                                        <Table.Td>{campaign.type}</Table.Td>
                                        <Table.Td>
                                            <Badge tone={statusMeta(crmCampaignStatus, campaign.status, t).tone}>
                                                {statusMeta(crmCampaignStatus, campaign.status, t).label}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>{campaign.logs_count}</Table.Td>
                                        <Table.Td className="text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                {can("crm-campaigns-update") && (
                                                    <Link
                                                        href={route("crm-campaigns.edit", campaign.id)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-warning-200 bg-warning-50 text-warning-600 hover:bg-warning-100 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300"
                                                    >
                                                        <IconPencil size={16} />
                                                    </Link>
                                                )}
                                                {can("crm-campaigns-delete") && (
                                                    <IconButton
                                                        label={t("common.a11y.deleteName", { name: campaign.name })}
                                                        variant="secondary"
                                                        onClick={() => setConfirming(campaign)}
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
                                <Table.Empty colSpan={5} message={t("campaigns.empty")}>
                                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                                        <IconBroadcast size={28} className="text-slate-400" />
                                    </div>
                                </Table.Empty>
                            )}
                        </Table.Tbody>
                    </Table>
                </Table.Card>

                {campaigns.last_page > 1 && <Pagination links={campaigns.links} />}
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                onClose={() => setConfirming(null)}
                onConfirm={handleDelete}
                title={t("campaigns.deleteTitle")}
                description={t("campaigns.deleteDescription", { name: confirming?.name })}
            />
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
