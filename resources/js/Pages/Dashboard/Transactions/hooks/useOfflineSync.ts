import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
import { syncOfflineTransactions, resolveOfflineTransaction } from "@/Services/transactions";
import { useTranslation } from "react-i18next";
import {
    getPendingTransactions,
    getPendingCount,
    getQueueRecords,
    updatePendingTransaction,
    removePendingTransaction,
    retryQueueRecord,
    discardQueueRecord,
    backoffDelayMs,
    canAutoRetry,
    OFFLINE_MAX_ATTEMPTS,
} from "@/Utils/offlineDb";

/**
 * Offline sync orchestration for the POS.
 *
 * Owns the queue state (records, status counts, last-sync timestamp) so the
 * UI can render an observability card, and exposes the interventions:
 * retry a failed record, resolve a conflict (keep server / override qty /
 * discard), and force a flush. Auto-retry follows exponential backoff
 * (see `backoffDelayMs`) and stops at `OFFLINE_MAX_ATTEMPTS`.
 */
export default function useOfflineSync(offlineScopeKey) {
    const { t } = useTranslation();
    const [pendingSyncCount, setPendingSyncCount] = useState(0);
    const [queueRecords, setQueueRecords] = useState([]);
    const [lastSyncedAt, setLastSyncedAt] = useState(null);
    const flushPromiseRef = useRef(null);
    const retryTimerRef = useRef(null);

    const refresh = useCallback(async () => {
        try {
            const [records, count] = await Promise.all([
                getQueueRecords(offlineScopeKey),
                getPendingCount(offlineScopeKey),
            ]);
            setQueueRecords(records);
            setPendingSyncCount(count);
        } catch {
            // IndexedDB unavailable (private mode, etc.)
        }
    }, [offlineScopeKey]);

    const flushPendingTransactions = useCallback(async () => {
        if (!navigator.onLine) return;
        if (flushPromiseRef.current) return flushPromiseRef.current;

        flushPromiseRef.current = (async () => {
            const pending = await getPendingTransactions(offlineScopeKey);

            // Only records that are not exhausted and past their backoff
            // window are sent automatically; the rest wait for manual retry.
            const sendable = pending.filter(
                (row) =>
                    ["pending", "failed"].includes(row.status) &&
                    canAutoRetry(row)
            );

            if (sendable.length === 0) {
                await refresh();

                return;
            }

            const attemptAt = new Date().toISOString();
            await Promise.all(
                sendable.map((row) =>
                    updatePendingTransaction(row.id, {
                        status: "syncing",
                        attempts: (row.attempts ?? 0) + 1,
                        last_attempt_at: attemptAt,
                        next_attempt_at: new Date(
                            Date.now() +
                                backoffDelayMs((row.attempts ?? 0) + 1)
                        ).toISOString(),
                    })
                )
            );

            let data;
            try {
                ({ data } = await syncOfflineTransactions(
                    sendable.map((row) => ({
                        ...row.data,
                        queue_id: row.id,
                    }))
                ));
            } catch (error) {
                // Axios-style error: response.data.message carries the server reason.
                const requestError = error as {
                    response?: { data?: { message?: string } };
                };
                const reason =
                    requestError.response?.data?.message ||
                    t("transactions.serverUnavailableRetry");
                await Promise.all(
                    sendable.map((row) =>
                        updatePendingTransaction(row.id, {
                            status: "failed",
                            last_error: reason,
                            last_attempt_at: new Date().toISOString(),
                            next_attempt_at: new Date(
                                Date.now() +
                                    backoffDelayMs(
                                        (row.attempts ?? 0) + 1
                                    )
                            ).toISOString(),
                        })
                    )
                );
                await refresh();

                return;
            }

            const results = data?.data?.results || [];
            let synced = 0;
            let lastSuccessAt = null;

            for (let i = 0; i < sendable.length; i++) {
                const result = results[i];
                const row = sendable[i];
                const now = new Date().toISOString();

                if (!result) {
                    await updatePendingTransaction(row.id, {
                        status: "failed",
                        last_error: t("transactions.incompleteSyncResult"),
                        last_attempt_at: now,
                        next_attempt_at: new Date(
                            Date.now() + backoffDelayMs((row.attempts ?? 0) + 1)
                        ).toISOString(),
                    });
                    continue;
                }

                if (
                    ["synced", "pending_approval", "duplicate"].includes(
                        result.status
                    )
                ) {
                    await updatePendingTransaction(row.id, {
                        status:
                            result.status === "pending_approval"
                                ? "synced"
                                : result.status,
                        synced_at: now,
                        last_attempt_at: now,
                        last_error: null,
                        next_attempt_at: null,
                    });
                    await removePendingTransaction(row.id);
                    synced++;
                    lastSuccessAt = now;
                } else {
                    await updatePendingTransaction(row.id, {
                        status: result.status === "conflict" ? "conflict" : "failed",
                        last_error: result.reason || t("transactions.unknownError"),
                        last_attempt_at: now,
                        next_attempt_at: new Date(
                            Date.now() + backoffDelayMs((row.attempts ?? 0) + 1)
                        ).toISOString(),
                    });
                    toast.error(
                        t("transactions.syncFailed", {
                            message: result.reason || t("transactions.unknownError"),
                        })
                    );
                }
            }

            if (synced > 0) {
                setLastSyncedAt(lastSuccessAt);
                toast.success(
                    t("transactions.syncSuccess", { count: synced }),
                    { duration: 2500 }
                );
                router.reload({ only: ["carts", "carts_total"] });
            }

            await refresh();
        })().finally(() => {
            flushPromiseRef.current = null;
        });

        return flushPromiseRef.current;
    }, [offlineScopeKey, refresh, t]);

    const retryRecord = useCallback(
        async (id) => {
            await retryQueueRecord(id);
            await refresh();
            await flushPendingTransactions();
        },
        [refresh, flushPendingTransactions]
    );

    const discardRecord = useCallback(
        async (id) => {
            await discardQueueRecord(id);
            await refresh();
            toast.success(t("transactions.queue.discarded"));
        },
        [refresh, t]
    );

    /**
     * Resolve one conflict through the server: `keep_server` retires the
     * queued record (the server copy wins); `override` replaces the server
     * transaction with the queued payload (optional new qty) and retires
     * the record. Either way the record leaves the queue.
     */
    const resolveRecord = useCallback(
        async (row, action, qty = null) => {
            const data = row.data ?? {};
            const payload =
                action === "override"
                    ? {
                          ...data,
                          items: (data.items ?? []).map((item) =>
                              qty != null ? { ...item, qty } : item
                          ),
                      }
                    : {};

            try {
                await resolveOfflineTransaction(row.client_uuid, {
                    action,
                    ...payload,
                });
            } catch (error) {
                const requestError = error as {
                    response?: { data?: { message?: string } };
                };
                toast.error(
                    requestError.response?.data?.message ||
                        t("transactions.queue.resolveFailed")
                );

                return;
            }

            await removePendingTransaction(row.id);
            await refresh();
            toast.success(
                action === "keep_server"
                    ? t("transactions.queue.serverKept")
                    : t("transactions.queue.qtyOverridden")
            );
        },
        [refresh, t]
    );

    useEffect(() => {
        refresh();

        if (navigator.onLine) {
            flushPendingTransactions().catch(() => {});
        }
    }, [refresh, flushPendingTransactions]);

    useEffect(() => {
        const handleOnline = () => {
            flushPendingTransactions().catch(() => {});
        };

        window.addEventListener("online", handleOnline);

        return () => window.removeEventListener("online", handleOnline);
    }, [flushPendingTransactions]);

    // Schedule the next automatic retry for records still inside their
    // backoff window, so a queued sale does not wait for a manual refresh.
    useEffect(() => {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;

        if (!navigator.onLine) return;

        const pendingAt = queueRecords
            .filter((row) => ["pending", "failed"].includes(row.status))
            .map((row) => {
                const next = Date.parse(row.next_attempt_at || "");

                return Number.isFinite(next) ? next : Date.now();
            });

        if (pendingAt.length === 0) return;

        const delay = Math.max(...pendingAt.map((at) => at - Date.now()));

        if (delay <= 0) {
            flushPendingTransactions().catch(() => {});

            return;
        }

        retryTimerRef.current = setTimeout(() => {
            flushPendingTransactions().catch(() => {});
        }, delay);

        return () => {
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        };
    }, [queueRecords, flushPendingTransactions]);

    const queueSummary = useMemo(() => {
        const byStatus = { pending: 0, syncing: 0, failed: 0, conflict: 0 };

        for (const row of queueRecords) {
            if (row.status in byStatus) byStatus[row.status] += 1;
        }

        return {
            pending: byStatus.pending,
            syncing: byStatus.syncing,
            failed: byStatus.failed,
            conflict: byStatus.conflict,
            total: queueRecords.length,
            exhausted: queueRecords.filter(
                (row) => (row.attempts ?? 0) >= OFFLINE_MAX_ATTEMPTS
            ).length,
            lastSyncedAt,
        };
    }, [queueRecords, lastSyncedAt]);

    return {
        pendingSyncCount,
        queueRecords,
        queueSummary,
        lastSyncedAt,
        refreshPendingCount: refresh,
        flushPendingTransactions,
        retryRecord,
        discardRecord,
        resolveRecord,
    };
}