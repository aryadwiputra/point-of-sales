import { useCallback, useEffect, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import toast from "react-hot-toast";
import { syncOfflineTransactions } from "@/Services/transactions";
import {
    getPendingTransactions,
    getPendingCount,
    updatePendingTransaction,
    removePendingTransaction,
} from "@/Utils/offlineDb";

export default function useOfflineSync(offlineScopeKey) {
    const [, setPendingSyncCount] = useState(0);
    const flushPromiseRef = useRef(null);

    const refreshPendingCount = useCallback(async () => {
        try {
            setPendingSyncCount(await getPendingCount(offlineScopeKey));
        } catch {
            // IndexedDB unavailable
        }
    }, [offlineScopeKey]);

    const flushPendingTransactions = useCallback(async () => {
        if (!navigator.onLine) return;
        if (flushPromiseRef.current) return flushPromiseRef.current;

        flushPromiseRef.current = (async () => {
            const pending = await getPendingTransactions(offlineScopeKey);
            const sendable = pending.filter((row) =>
                ["pending", "failed"].includes(row.status)
            );
            if (sendable.length === 0) return;

            const attemptAt = new Date().toISOString();
            await Promise.all(
                sendable.map((row) =>
                    updatePendingTransaction(row.id, {
                        status: "syncing",
                        attempts: (row.attempts ?? 0) + 1,
                        last_attempt_at: attemptAt,
                    })
                )
            );

            let data;
            try {
                ({ data } = await syncOfflineTransactions(
                    sendable.map((row) => ({
                        ...row.data,
                        queue_id: row.id,
                    })),
                ));
            } catch (error) {
                const reason =
                    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                    "Server tidak tersedia. Transaksi akan dicoba lagi.";
                await Promise.all(
                    sendable.map((row) =>
                        updatePendingTransaction(row.id, {
                            status: "failed",
                            last_error: reason,
                            last_attempt_at: new Date().toISOString(),
                        })
                    )
                );
                await refreshPendingCount();
                return;
            }

            const results = data?.data?.results || [];
            let synced = 0;

            for (let i = 0; i < sendable.length; i++) {
                const result = results[i];
                const row = sendable[i];

                if (!result) {
                    await updatePendingTransaction(row.id, {
                        status: "failed",
                        last_error: "Server mengembalikan hasil sync yang tidak lengkap.",
                        last_attempt_at: new Date().toISOString(),
                    });
                    continue;
                }

                if (["synced", "pending_approval", "duplicate"].includes(result.status)) {
                    await updatePendingTransaction(row.id, {
                        status: result.status === "pending_approval" ? "synced" : result.status,
                        synced_at: new Date().toISOString(),
                        last_attempt_at: new Date().toISOString(),
                        last_error: null,
                    });
                    await removePendingTransaction(row.id);
                    synced++;
                } else {
                    await updatePendingTransaction(row.id, {
                        status: result.status === "conflict" ? "conflict" : "failed",
                        last_error: result.reason || "kesalahan tidak diketahui",
                        last_attempt_at: new Date().toISOString(),
                    });
                    toast.error(
                        `Sync gagal: ${result.reason || "kesalahan tidak diketahui"}`
                    );
                }
            }

            if (synced > 0) {
                toast.success(
                    `${synced} transaksi offline tersinkronisasi. Page akan dimuat ulang.`,
                    { duration: 2500 }
                );
                router.reload({ only: ["carts", "carts_total"] });
            }

            await refreshPendingCount();
        })().finally(() => {
            flushPromiseRef.current = null;
        });

        return flushPromiseRef.current;
    }, [offlineScopeKey, refreshPendingCount]);

    useEffect(() => {
        refreshPendingCount();

        if (navigator.onLine) {
            flushPendingTransactions().catch(() => {});
        }
    }, [refreshPendingCount, flushPendingTransactions]);

    useEffect(() => {
        const handleOnline = () => {
            flushPendingTransactions().catch(() => {});
        };

        window.addEventListener("online", handleOnline);
        return () => window.removeEventListener("online", handleOnline);
    }, [flushPendingTransactions]);

    return { refreshPendingCount, flushPendingTransactions };
}