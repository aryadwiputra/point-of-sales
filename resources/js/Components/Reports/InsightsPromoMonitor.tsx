import Table from "@/Components/UI/Table";
import { formatDateTime } from "@/Utils/format";
import {
    promoKindLabel,
    promoStatusConfig,
    promoStatusLabel,
} from "@/Components/Reports/insightsConfig";
import { useTranslation } from "react-i18next";

export default function InsightsPromoMonitor({ promoMonitor }) {
    const { t } = useTranslation();
    const promoSummary = promoMonitor?.summary || {};
    const promoActiveRules = promoMonitor?.active_rules || [];
    const promoScheduledRules = promoMonitor?.scheduled_rules || [];
    const promoRecentAudits = promoMonitor?.recent_audits || [];

    return (
        <Table.Card title={t("reports.insights.promoMonitor")}>
            <div className="mb-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Promo Aktif
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(promoSummary.active ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Promo Terjadwal
                    </p>
                    <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                        {(promoSummary.scheduled ?? 0).toLocaleString("id-ID")}
                    </p>
                </div>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
                {Object.entries(promoSummary.by_kind || {}).map(
                    ([key, count]) => (
                        <span
                            key={key}
                            className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                            {promoKindLabel[key] ? t(promoKindLabel[key]) : key}:{" "}
                            {Number(count).toLocaleString("id-ID")}
                        </span>
                    )
                )}
            </div>
            <Table>
                <Table.Thead>
                    <tr>
                        <Table.Th>{t("pricingRules.rule")}</Table.Th>
                        <Table.Th>{t("common.labels.type")}</Table.Th>
                        <Table.Th>{t("common.labels.status")}</Table.Th>
                        <Table.Th>{t("reports.insights.period")}</Table.Th>
                    </tr>
                </Table.Thead>
                <Table.Tbody>
                    {[...promoActiveRules, ...promoScheduledRules]
                        .slice(0, 8)
                        .length > 0 ? (
                        [...promoActiveRules, ...promoScheduledRules]
                            .slice(0, 8)
                            .map((item) => {
                                const status =
                                    promoStatusConfig[
                                        item.status_label
                                    ] ||
                                    promoStatusConfig.inactive;

                                return (
                                    <tr key={`${item.status_label}-${item.id}`}>
                                        <Table.Td>
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {item.name}
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.product_title ||
                                                        item.category_name ||
                                                        item.target_type}
                                                </p>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            {promoKindLabel[item.kind]
                                                ? t(promoKindLabel[item.kind])
                                                : item.kind}
                                        </Table.Td>
                                        <Table.Td>
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                            >
                                                {promoStatusLabel(item.status_label, t)}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="text-sm text-slate-600 dark:text-slate-300">
                                                <div>
                                                    {formatDateTime(
                                                        item.starts_at,
                                                        {
                                                            dateStyle:
                                                                "medium",
                                                            timeStyle:
                                                                "short",
                                                        }
                                                    )}
                                                </div>
                                                <div>
                                                    {formatDateTime(
                                                        item.ends_at,
                                                        {
                                                            dateStyle:
                                                                "medium",
                                                            timeStyle:
                                                                "short",
                                                        }
                                                    )}
                                                </div>
                                            </div>
                                        </Table.Td>
                                    </tr>
                                );
                            })
                    ) : (
                        <Table.Empty
                            colSpan={4}
                            message={t("reports.insights.emptyPromo")}
                        />
                    )}
                </Table.Tbody>
            </Table>
            <div className="mt-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Audit Promo Terbaru
                </h3>
                {promoRecentAudits.length > 0 ? (
                    promoRecentAudits.map((audit) => (
                        <div
                            key={audit.id}
                            className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60"
                        >
                            <p className="font-medium text-slate-800 dark:text-slate-100">
                                {audit.description}
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {audit.event} •{" "}
                                {formatDateTime(audit.created_at, {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                })}
                            </p>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Belum ada audit promo terbaru.
                    </p>
                )}
            </div>
        </Table.Card>
    );
}