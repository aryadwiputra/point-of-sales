import Table from "@/Components/UI/Table";
import { formatDateTime } from "@/Utils/format";
import { crmCampaignTypeLabel } from "@/Components/Reports/insightsConfig";
import { useTranslation } from "react-i18next";

export default function InsightsCrm({ crmOperations }) {
    const { t } = useTranslation();
    const crmSummary = crmOperations?.summary || {};
    const crmRecentCampaigns = crmOperations?.recent_campaigns || [];

    return (
        <Table.Card title={t("reports.insights.crmSnapshot")}>
            <div className="mb-4 grid gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Segment Aktif
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(crmSummary.segments_active ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Campaign Draft/Ready
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(
                            (crmSummary.campaigns_draft ?? 0) +
                            (crmSummary.campaigns_ready ?? 0)
                        ).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Queue Ready
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(
                            crmSummary.queue_ready_to_send ?? 0
                        ).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Queue Sent
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(crmSummary.queue_sent ?? 0).toLocaleString(
                            "id-ID"
                        )}
                    </p>
                </div>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Manual Segment:{" "}
                    {Number(
                        crmSummary.segments_manual ?? 0
                    ).toLocaleString("id-ID")}
                </span>
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Auto Segment:{" "}
                    {Number(
                        crmSummary.segments_auto ?? 0
                    ).toLocaleString("id-ID")}
                </span>
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Memberships:{" "}
                    {Number(
                        crmSummary.memberships_total ?? 0
                    ).toLocaleString("id-ID")}
                </span>
                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Campaign Processed:{" "}
                    {Number(
                        crmSummary.campaigns_processed ?? 0
                    ).toLocaleString("id-ID")}
                </span>
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>{t("crmReminders.campaign")}</Table.Th>
                        <Table.Th>{t("common.labels.type")}</Table.Th>
                        <Table.Th>{t("common.labels.status")}</Table.Th>
                        <Table.Th className="text-right">Target</Table.Th>
                        <Table.Th>{t("reports.insights.processed")}</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {crmRecentCampaigns.length > 0 ? (
                        crmRecentCampaigns.map((campaign) => (
                            <tr key={campaign.id}>
                                <Table.Td>{campaign.name}</Table.Td>
                                <Table.Td>
                                    {crmCampaignTypeLabel[campaign.type]
                                        ? t(crmCampaignTypeLabel[campaign.type])
                                        : campaign.type}
                                </Table.Td>
                                <Table.Td>{campaign.status}</Table.Td>
                                <Table.Td className="text-right">
                                    {campaign.logs_count}
                                </Table.Td>
                                <Table.Td>
                                    {formatDateTime(
                                        campaign.processed_at ||
                                            campaign.created_at,
                                        {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        }
                                    )}
                                </Table.Td>
                            </tr>
                        ))
                    ) : (
                        <Table.Empty
                            colSpan={5}
                            message={t("reports.insights.emptyCampaign")}
                        />
                    )}
                </Table.Tbody>
            </Table>
        </Table.Card>
    );
}