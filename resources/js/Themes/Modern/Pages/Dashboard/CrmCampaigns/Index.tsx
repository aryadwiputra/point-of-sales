import { useState } from "react";
import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Badge from "@/Themes/Modern/Components/UI/Badge";
import { IconButton, buttonStyles } from "@/Themes/Modern/Components/UI/Button";
import Card from "@/Themes/Modern/Components/UI/Card";
import ConfirmDialog from "@/Themes/Modern/Components/UI/ConfirmDialog";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import { Field } from "@/Themes/Modern/Components/UI/Field";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import Pagination from "@/Themes/Modern/Components/UI/Pagination";
import Select from "@/Themes/Modern/Components/UI/Select";
import Table from "@/Themes/Modern/Components/UI/Table";
import { IconBroadcast, IconCirclePlus, IconPencil, IconTrash } from "@tabler/icons-react";
import { useAuthorization } from "@/Utils/authorization";
import { crmCampaignStatus, statusMeta } from "@/Utils/status";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

type ModernTone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneMap: Record<string, ModernTone> = {
    slate: "neutral",
    primary: "accent",
    success: "success",
    warning: "warning",
    danger: "danger",
    neutral: "neutral",
    accent: "accent",
};

const modernTone = (tone: string): ModernTone => toneMap[tone] ?? "neutral";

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
                                    className: "shadow-lg shadow-[var(--m-accent)]/30",
                                })}
                            >
                                <IconCirclePlus size={18} />{t("campaigns.createCampaign")}
                            </Link>
                        )
                    }
                />

                <Card bodyClassName="p-4" className="mb-4">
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
                </Card>

                <Card title={t("campaigns.listTitle")} bodyClassName="p-0">
                    <div className="overflow-x-auto">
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
                                                <Link href={route("crm-campaigns.show", campaign.id)} className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent)]">
                                                    {campaign.name}
                                                </Link>
                                                <p className="text-xs text-[var(--m-muted)]">
                                                    {t("common.labels.createdByWithName", { name: campaign.creator?.name || "-" })}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>{campaign.type}</Table.Td>
                                            <Table.Td>
                                                <Badge tone={modernTone(statusMeta(crmCampaignStatus, campaign.status, t).tone)}>
                                                    {statusMeta(crmCampaignStatus, campaign.status, t).label}
                                                </Badge>
                                            </Table.Td>
                                            <Table.Td>{campaign.logs_count}</Table.Td>
                                            <Table.Td className="text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {can("crm-campaigns-update") && (
                                                        <Link
                                                            href={route("crm-campaigns.edit", campaign.id)}
                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--m-warning)]/30 bg-[var(--m-warning)]/10 text-[var(--m-warning)] hover:bg-[var(--m-warning)]/20"
                                                        >
                                                            <IconPencil size={16} />
                                                        </Link>
                                                    )}
                                                    {can("crm-campaigns-delete") && (
                                                        <IconButton
                                                            label={t("common.a11y.deleteName", { name: campaign.name })}
                                                            variant="secondary"
                                                            onClick={() => setConfirming(campaign)}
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
                                                    <EmptyState icon={IconBroadcast} title={t("campaigns.empty")} />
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
