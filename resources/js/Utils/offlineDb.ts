import { openDB } from "idb";

const DB_NAME = "pos-offline";
const DB_VERSION = 3;

/**
 * Queue record shape (v2):
 * {
 *   id,                       // auto-increment key
 *   data,                     // canonical offline transaction payload
 *   client_uuid,              // stable UUID for idempotency
 *   scope_key,                // user + active warehouse isolation key
 *   status,                   // pending | syncing | synced | duplicate | conflict | failed
 *   attempts,                 // flush attempts so far
 *   last_error,               // server reason on last failure
 *   last_attempt_at,          // ISO timestamp of last sync attempt
 *   next_attempt_at,          // ISO timestamp: earliest auto-retry (backoff)
 *   synced_at,                // ISO timestamp of confirmed sync
 *   created_at,               // ISO timestamp queued
 * }
 *
 * v1 records (no metadata) are normalized lazily on read/write so an
 * upgrade can never corrupt or drop queued sales.
 */

function normalizeQueueRecord(record) {
    return {
        ...record,
        client_uuid: record.client_uuid ?? record.data?.client_uuid ?? null,
        status: record.status ?? "pending",
        scope_key: record.scope_key ?? null,
        attempts: record.attempts ?? 0,
        last_error: record.last_error ?? null,
        last_attempt_at: record.last_attempt_at ?? null,
        next_attempt_at: record.next_attempt_at ?? null,
        synced_at: record.synced_at ?? null,
        created_at: record.created_at ?? new Date().toISOString(),
    };
}

/** A record stops auto-retrying once it reaches this many attempts. */
export const OFFLINE_MAX_ATTEMPTS = 8;

const BACKOFF_BASE_MS = 30_000;
const BACKOFF_CAP_MS = 600_000;

/**
 * Exponential backoff for a record that already failed `attempts` times
 * (1-based). 30s, 60s, 120s, … capped at 10 minutes. Returns 0 when the
 * record has not failed yet so the first flush is immediate.
 */
export function backoffDelayMs(attempts: number): number {
    if (attempts <= 0) return 0;

    return Math.min(BACKOFF_BASE_MS * 2 ** (attempts - 1), BACKOFF_CAP_MS);
}

/**
 * Whether a queued record is eligible for an automatic flush attempt right
 * now: not exhausted (`attempts` below the cap) and past its backoff window.
 */
export function canAutoRetry(row, now = Date.now()) {
    if ((row.attempts ?? 0) >= OFFLINE_MAX_ATTEMPTS) return false;

    const next = Date.parse(row.next_attempt_at || "");

    if (Number.isFinite(next) && next > now) return false;

    return true;
}

const dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
        if (!db.objectStoreNames.contains("products")) {
            db.createObjectStore("products", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("customers")) {
            db.createObjectStore("customers", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("pricing")) {
            db.createObjectStore("pricing", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("pending_transactions")) {
            db.createObjectStore("pending_transactions", {
                keyPath: "id",
                autoIncrement: true,
            });
        }
    },
});

export async function cacheProducts(products) {
    const db = await dbPromise;
    const tx = db.transaction("products", "readwrite");
    for (const product of products) {
        await tx.store.put(product);
    }
    await tx.done;
}

export async function getCachedProducts() {
    const db = await dbPromise;
    return db.getAll("products");
}

export async function cacheCustomers(customers) {
    const db = await dbPromise;
    const tx = db.transaction("customers", "readwrite");
    for (const customer of customers) {
        await tx.store.put(customer);
    }
    await tx.done;
}

export async function getCachedCustomers() {
    const db = await dbPromise;
    return db.getAll("customers");
}

export async function queueTransaction(transactionData, scopeKey = null) {
    const db = await dbPromise;
    return db.add(
        "pending_transactions",
        normalizeQueueRecord({
            data: transactionData,
            scope_key: scopeKey,
            created_at: new Date().toISOString(),
        })
    );
}

export async function getPendingTransactions(scopeKey = null) {
    const db = await dbPromise;
    const rows = await db.getAll("pending_transactions");
    const staleSyncCutoff = Date.now() - 5 * 60 * 1000;

    return rows
        .map(normalizeQueueRecord)
        .map((row) => {
            const lastAttempt = Date.parse(row.last_attempt_at || "");

            return row.status === "syncing" &&
                Number.isFinite(lastAttempt) &&
                lastAttempt < staleSyncCutoff
                ? { ...row, status: "failed", last_error: "Sync sebelumnya terhenti." }
                : row;
        })
        // Null scope is a legacy v1 row. Keep it visible so an upgrade cannot
        // strand a sale; all newly queued rows are strictly scoped.
        .filter((row) => row.scope_key === null || row.scope_key === scopeKey);
}

export async function getPendingCount(scopeKey = null) {
    const rows = await getPendingTransactions(scopeKey);

    return rows.filter(
        (row) => !["synced", "duplicate"].includes(row.status)
    ).length;
}

/** Active queue records (not yet synced/duplicated), scoped like getPendingTransactions. */
export async function getQueueRecords(scopeKey = null) {
    const rows = await getPendingTransactions(scopeKey);

    return rows.filter((row) => !["synced", "duplicate"].includes(row.status));
}

/** Reset a record for a fresh automatic attempt (manual "Coba lagi"). */
export async function retryQueueRecord(id) {
    await updatePendingTransaction(id, {
        status: "pending",
        attempts: 0,
        next_attempt_at: null,
        last_error: null,
    });
}

/** Discard a queued record (conflict resolution "Buang"). */
export async function discardQueueRecord(id) {
    return removePendingTransaction(id);
}

/** Replace a queued record's payload (conflict resolution "override qty"). */
export async function overrideQueueData(id, data) {
    await updatePendingTransaction(id, { data });
}

export async function pruneExpiredPendingTransactions(maxAgeDays = 30) {
    const db = await dbPromise;
    const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
    const tx = db.transaction("pending_transactions", "readwrite");
    let cursor = await tx.store.openCursor();

    while (cursor) {
        const row = normalizeQueueRecord(cursor.value);
        const createdAt = Date.parse(row.created_at);
        const terminal = ["failed", "conflict"].includes(row.status);

        if (terminal && Number.isFinite(createdAt) && createdAt < cutoff) {
            await cursor.delete();
        }

        cursor = await cursor.continue();
    }

    await tx.done;
}

export async function updatePendingTransaction(id, changes) {
    const db = await dbPromise;
    const current = await db.get("pending_transactions", id);
    if (!current) return;
    await db.put(
        "pending_transactions",
        normalizeQueueRecord({ ...current, ...changes })
    );
}

export async function removePendingTransaction(id) {
    const db = await dbPromise;
    return db.delete("pending_transactions", id);
}

export async function clearPendingTransactions() {
    const db = await dbPromise;
    await db.clear("pending_transactions");
}
