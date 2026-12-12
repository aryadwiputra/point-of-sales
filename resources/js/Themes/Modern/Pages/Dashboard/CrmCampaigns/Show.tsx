import DashboardLayout from "@/Themes/Modern/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Themes/Modern/Components/UI/Button";
import Card from "@/Themes/Modern/Components/UI/Card";
import Table from "@/Themes/Modern/Components/UI/Table";
import PageHeader from "@/Themes/Modern/Components/UI/PageHeader";
import EmptyState from "@/Themes/Modern/Components/UI/EmptyState";
import { IconArrowLeft, IconBrandWhatsapp, IconChecks, IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { formatDateTime } from "@/Utils/format";
import { useTranslation } from "react-i18next";

export default function Show({ campaign }) {
    const { t } = useTranslation();
    const processCampaign = () => {
        router.post(route("crm-campaigns.process", campaign.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("campaigns.processed")),
            onError: () => toast.error(t("campaigns.processFailed")),
        });
    };

    const cancelCampaign = () => {
        router.post(route("crm-campaigns.cancel", campaign.id), {}, {
            preserveScroll: true,
            onSuccess: () => toast.success(t("campaigns.cancelledToast")),
            onError: () => toast.error(t("campaigns.cancelFailed")),
        });
    };

    return (
        <>
            <Head title={campaign.name} />
            <div className="mb-6">
                <Link href={route("crm-campaigns.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-[var(--m-muted)] hover:text-[var(--m-accent)]">
                    <IconArrowLeft size={16} />{t("campaigns.back")}
                </Link>
                <PageHeader
                    title={campaign.name}
                    description={`${campaign.type} • status ${campaign.status} • diproses ${formatDateTime(campaign.processed_at, { dateStyle: "medium", timeStyle: "short" })}`}
                    actions={
                        <div className="flex gap-2">
                            {campaign.status === "draft" && (
                                <Button onClick={processCampaign}>
                                    <IconPlayerPlay size={16} />{t("campaigns.processAudience")}
                                </Button>
                            )}
                            {campaign.status !== "cancelled" && campaign.status !== "processed" && (
                                <Button variant="danger" onClick={cancelCampaign}>
                                    <IconPlayerStop size={16} />{t("common.buttons.cancelAction")}
                                </Button>
                            )}
                        </div>
                    }
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Card title={t("campaigns.deliveryLogs")} bodyClassName="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{t("common.labels.customer")}</Table.Th>
                                        <Table.Th>{t("common.labels.status")}</Table.Th>
                                        <Table.Th>{t("campaigns.payload")}</Table.Th>
                                        <Table.Th className="w-36 text-center">{t("common.labels.action")}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {campaign.logs.length > 0 ? (
                                        campaign.logs.map((log) => (
                                            <Table.Tr key={log.id}>
                                                <Table.Td>
                                                    <Link href={log.customer ? route("customers.show", log.customer.id) : "#"} className="font-semibold text-[var(--m-text)] hover:text-[var(--m-accent)]">
                                                        {log.customer?.name || t("campaigns.withoutCustomer")}
                                                    </Link>
                                                    <p className="text-xs text-[var(--m-muted)]">{log.customer?.no_telp || "-"}</p>
                                                </Table.Td>
                                                <Table.Td>{log.status}</Table.Td>
                                                <Table.Td>
                                                    <p className="line-clamp-2 text-sm text-[var(--m-muted)]">{log.payload?.message || "-"}</p>
                                                </Table.Td>
                                                <Table.Td className="text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {log.payload?.whatsapp_url && (
                                                            <a
                                                                href={log.payload.whatsapp_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                aria-label={t("campaigns.openWhatsApp")}
                                                                className={buttonStyles({
                                                                    size: "sm",
                                                                    iconOnly: true,
                                                                    variant: "secondary",
                                                                    className: "border-[var(--m-success)]/30 bg-[var(--m-success)]/10 text-[var(--m-success)] hover:bg-[var(--m-success)]/20",
                                                                })}
                                                            >
                                                                <IconBrandWhatsapp size={16} />
                                                            </a>
                                                        )}
                                                        {log.status !== "sent" && (
                                                            <IconButton
                                                                label={t("campaigns.markSent")}
                                                                variant="secondary"
                                                                onClick={() => router.post(route("crm-campaign-logs.mark-sent", log.id))}
                                                                className="border-[var(--m-accent)]/30 bg-[var(--m-accent)]/10 text-[var(--m-accent)] hover:bg-[var(--m-accent)]/20"
                                                            >
                                                                <IconChecks size={16} />
                                                            </IconButton>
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
                                                        <EmptyState title={t("campaigns.noLogs")} />
                                                    </div>
                                                </Table.Td>
                                            </Table.Tr>
                                        </Table.Tbody>
                                    )}
                                </Table.Tbody>
                            </Table>
                        </div>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card title={t("campaigns.audienceSnapshot")} bodyClassName="p-5">
                        <div className="rounded-xl bg-[var(--m-surface-muted)] p-4">
                            <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-[var(--m-muted)]">
                                {JSON.stringify(campaign.audience_snapshot || [], null, 2)}
                            </pre>
                        </div>
                    </Card>

                    <Card title={t("campaigns.messageTemplate")} bodyClassName="p-5">
                        <p className="whitespace-pre-wrap text-sm text-[var(--m-muted)]">
                            {campaign.message_template || "-"}
                        </p>
                    </Card>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
