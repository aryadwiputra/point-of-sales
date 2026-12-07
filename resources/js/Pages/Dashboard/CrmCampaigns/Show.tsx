import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, Link, router } from "@inertiajs/react";
import Button, { IconButton, buttonStyles } from "@/Components/UI/Button";
import Table from "@/Components/UI/Table";
import PageHeader from "@/Components/UI/PageHeader";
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
                <Link href={route("crm-campaigns.index")} className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600">
                    <IconArrowLeft size={16} />{t("campaigns.back")}</Link>
                <PageHeader
                    title={campaign.name}
                    description={`${campaign.type} • status ${campaign.status} • diproses ${formatDateTime(campaign.processed_at, { dateStyle: "medium", timeStyle: "short" })}`}
                    actions={
                        <div className="flex gap-2">
                            {campaign.status === "draft" && (
                                <Button onClick={processCampaign}>
                                    <IconPlayerPlay size={16} />{t("campaigns.processAudience")}</Button>
                            )}
                            {campaign.status !== "cancelled" && campaign.status !== "processed" && (
                                <Button variant="danger" onClick={cancelCampaign}>
                                    <IconPlayerStop size={16} />{t("common.buttons.cancelAction")}</Button>
                            )}
                        </div>
                    }
                />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
                <div className="space-y-6">
                    <Table.Card title={t("campaigns.deliveryLogs")}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{t("common.labels.customer")}</Table.Th>
                                    <Table.Th>{t("common.labels.status")}</Table.Th>
                                    <Table.Th>{t("campaigns.payload")}</Table.Th>
                                    <Table.Th align="center" className="w-36">{t("common.labels.action")}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {campaign.logs.length > 0 ? (
                                    campaign.logs.map((log) => (
                                        <Table.Tr key={log.id}>
                                            <Table.Td>
                                                <Link href={log.customer ? route("customers.show", log.customer.id) : "#"} className="font-semibold text-slate-800 hover:text-primary-600 dark:text-slate-100">
                                                    {log.customer?.name || t("campaigns.withoutCustomer")}
                                                </Link>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{log.customer?.no_telp || "-"}</p>
                                            </Table.Td>
                                            <Table.Td>{log.status}</Table.Td>
                                            <Table.Td>
                                                <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{log.payload?.message || "-"}</p>
                                            </Table.Td>
                                            <Table.Td align="center">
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
                                                                className:
                                                                    "border-success-200 bg-success-50 text-success-600 hover:bg-success-100",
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
                                                            className="border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100"
                                                        >
                                                            <IconChecks size={16} />
                                                        </IconButton>
                                                    )}
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))
                                ) : (
                                    <Table.Empty colSpan={4} message={t("campaigns.noLogs")} />
                                )}
                            </Table.Tbody>
                        </Table>
                    </Table.Card>
                </div>

                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("campaigns.audienceSnapshot")}</h2>
                        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                            <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">
                                {JSON.stringify(campaign.audience_snapshot || [], null, 2)}
                            </pre>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">{t("campaigns.messageTemplate")}</h2>
                        <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                            {campaign.message_template || "-"}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

Show.layout = (page) => <DashboardLayout children={page} />;
