import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    IconAlertTriangle,
    IconClockHour4,
    IconRefresh,
    IconTrash,
    IconCloudUpload,
} from "@tabler/icons-react";
import Badge from "@/Components/UI/Badge";
import Button from "@/Components/UI/Button";
import Modal from "@/Components/UI/Modal";
import Input from "@/Components/UI/Input";
import { formatCurrency, formatTime } from "@/Utils/format";

/**
 * Offline sync observability card for the POS.
 *
 * Renders the queue summary (pending / syncing / failed / conflict counts and
 * the last successful sync) and per-record interventions: retry a failed
 * record, or resolve a conflict (keep the server result, override qty, or
 * discard). Only visible while the queue is non-empty.
 */
export default function OfflineQueuePanel({
    queueSummary,
    queueRecords,
    products = [],
    onRetry,
    onDiscard,
    onResolve,
    onFlush,
}) {
    const { t } = useTranslation();
    const [overrideTarget, setOverrideTarget] = useState(null);
    const [overrideValue, setOverrideValue] = useState("");

    const productTitles = useMemo(() => {
        const titles = new Map();
        for (const product of products) {
            titles.set(product.id, product.title);
        }

        return titles;
    }, [products]);

    if (queueSummary.total === 0) return null;

    const describeRecord = (row) => {
        const items = row.data?.items ?? [];
        const names = items
            .map((item) => productTitles.get(item.product_id) ?? `#${item.product_id}`)
            .filter(Boolean);

        return names.length ? names.join(", ") : t("transactions.queue.itemsLabel");
    };

    const openOverride = (row) => {
        const qty = row.data?.items?.[0]?.qty ?? 1;
        setOverrideTarget(row);
        setOverrideValue(String(qty));
    };

    const submitOverride = () => {
        const qty = Number(overrideValue);

        if (overrideTarget && Number.isFinite(qty) && qty > 0) {
            onResolve(overrideTarget, "override", qty);
        }

        setOverrideTarget(null);
    };

    return (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-warning-50/60 dark:bg-warning-950/20 p-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    <IconCloudUpload size={16} />
                    {t("transactions.queue.title")}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                    {queueSummary.pending > 0 && (
                        <Badge tone="primary">
                            {queueSummary.pending} {t("transactions.queue.pending")}
                        </Badge>
                    )}
                    {queueSummary.syncing > 0 && (
                        <Badge tone="slate">
                            {queueSummary.syncing} {t("transactions.queue.syncing")}
                        </Badge>
                    )}
                    {queueSummary.failed > 0 && (
                        <Badge tone="danger">
                            {queueSummary.failed} {t("transactions.queue.failed")}
                        </Badge>
                    )}
                    {queueSummary.conflict > 0 && (
                        <Badge tone="warning">
                            {queueSummary.conflict} {t("transactions.queue.conflict")}
                        </Badge>
                    )}
                </div>
            </div>

            {queueSummary.lastSyncedAt && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <IconClockHour4 size={13} />
                    {t("transactions.queue.lastSynced", {
                        time: formatTime(queueSummary.lastSyncedAt),
                    })}
                </p>
            )}

            {(queueSummary.failed > 0 || queueSummary.conflict > 0) && (
                <ul className="mt-2 space-y-2">
                    {queueRecords
                        .filter((row) =>
                            ["failed", "conflict"].includes(row.status)
                        )
                        .map((row) => (
                            <li
                                key={row.id}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-2.5"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {describeRecord(row)}
                                        </p>
                                        {row.last_error && (
                                            <p className="mt-0.5 text-xs text-danger-600 dark:text-danger-400">
                                                {row.last_error}
                                            </p>
                                        )}
                                        {row.data?.grand_total != null && (
                                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                {formatCurrency(row.data.grand_total)}
                                            </p>
                                        )}
                                    </div>
                                    {row.status === "failed" ? (
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            iconOnly
                                            aria-label={t("transactions.queue.retry")}
                                            onClick={() => onRetry(row.id)}
                                        >
                                            <IconRefresh size={14} />
                                        </Button>
                                    ) : (
                                        <div className="flex shrink-0 gap-1.5">
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => onResolve(row, "keep_server")}
                                            >
                                                {t("transactions.queue.keepServer")}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => openOverride(row)}
                                            >
                                                {t("transactions.queue.overrideQty")}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                iconOnly
                                                aria-label={t("transactions.queue.discard")}
                                                onClick={() => onDiscard(row.id)}
                                            >
                                                <IconTrash size={14} />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))}
                </ul>
            )}

            {queueSummary.exhausted > 0 && (
                <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <IconAlertTriangle size={13} />
                        {t("transactions.queue.exhausted", {
                            count: queueSummary.exhausted,
                        })}
                    </p>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onFlush}
                    >
                        {t("transactions.queue.retryAll")}
                    </Button>
                </div>
            )}

            <Modal
                open={overrideTarget !== null}
                onClose={() => setOverrideTarget(null)}
                title={t("transactions.queue.overrideTitle")}
                size="sm"
            >
                <div className="space-y-3">
                    <Input
                        type="number"
                        min="1"
                        value={overrideValue}
                        onChange={(event) => setOverrideValue(event.target.value)}
                        aria-label={t("transactions.queue.overrideQty")}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") submitOverride();
                        }}
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setOverrideTarget(null)}
                        >
                            {t("transactions.queue.cancel")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={submitOverride}
                        >
                            {t("transactions.queue.apply")}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}