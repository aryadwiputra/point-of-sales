import { openDB } from "idb";

const DB_NAME = "pos-offline";
const DB_VERSION = 4;

/** Master-data object stores cached for offline use (Phase B). */
export const MASTER_DATA_STORES = [
    "products",
    "customers",
    "pricing",
    "_categories",
    "_regions",
    "_members",
    "_suppliers",
];

const META_STORE = "_meta";
const OFFLINE_CART_STORE = "_offline_cart";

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
        // Phase B master data: keyed by id (categories/members/suppliers) or
        // code (regions, matching GeoEntity { code, name }).
        const idStores = ["_categories", "_members", "_suppliers"];
        for (const store of idStores) {
            if (!db.objectStoreNames.contains(store)) {
                db.createObjectStore(store, { keyPath: "id" });
            }
        }
        if (!db.objectStoreNames.contains("_regions")) {
            db.createObjectStore("_regions", { keyPath: "code" });
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
            db.createObjectStore(META_STORE, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(OFFLINE_CART_STORE)) {
            db.createObjectStore(OFFLINE_CART_STORE, { keyPath: "id" });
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
        // "<user>:none" rows predate the scope-key fix (the warehouse id was
        // read off the wrong object shape) — re-attach them to the same
        // user's queue instead of stranding them.
        .filter((row) => {
            if (row.scope_key === null || row.scope_key === scopeKey) {
                return true;
            }

            const legacyUser = String(row.scope_key).split(":")[0];
            const currentUser = String(scopeKey).split(":")[0];

            return (
                legacyUser === currentUser &&
                String(row.scope_key).endsWith(":none")
            );
        });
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

/* ------------------------------------------------------------------ */
/* Phase B — master-data cache + offline cart                          */
/* ------------------------------------------------------------------ */

/** How long a cached master-data set is trusted before a refresh is due. */
const MASTER_DATA_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Bulk-replace a master-data store. Each record must carry the store's key
 * (id, or code for regions). Returns the number of records written.
 */
export async function cacheMasterData(store, records) {
    const db = await dbPromise;
    const tx = db.transaction(store, "readwrite");

    for (const record of records) {
        await tx.store.put(record);
    }

    await tx.done;

    return records.length;
}

/** Read every record from a master-data store. */
export async function getMasterData(store) {
    const db = await dbPromise;

    return db.getAll(store);
}

/** Record the moment master data for `store` was refreshed. */
export async function markMasterDataCached(store) {
    const db = await dbPromise;
    await db.put(META_STORE, { key: store, cached_at: new Date().toISOString() });
}

/**
 * Refresh the POS master-data set (called when online and the cache is stale).
 * Writes the five stores that ship with the Inertia page props and stamps one
 * freshness marker. Regions live in their own store (fetched once from
 * `regions.all`), so they are cached separately via `cacheRegions`.
 */
export async function refreshMasterData({
    products = [],
    customers = [],
    categories = [],
    members = [],
    suppliers = [],
}) {
    await cacheMasterData("products", products);
    await cacheMasterData("customers", customers);
    await cacheMasterData("_categories", categories);
    await cacheMasterData("_members", members);
    await cacheMasterData("_suppliers", suppliers);

    await markMasterDataCached("master_data");
}

/** Whether the page-prop master-data set is still fresh. */
export async function isMasterDataCached(ttlMs = MASTER_DATA_TTL_MS) {
    const db = await dbPromise;
    const meta = await db.get(META_STORE, "master_data");

    if (!meta?.cached_at) return false;

    return Date.now() - Date.parse(meta.cached_at) < ttlMs;
}

/**
 * Cache the full region tree (`{ code, name, level, parent_code }` records) and
 * mark it fresh. Fetched once from `regions.all`; forms cascade on `level` +
 * `parent_code` without extra requests while offline.
 */
export async function cacheRegions(regions) {
    await cacheMasterData("_regions", regions);
    await markMasterDataCached("regions_data");
}

/** Whether the region tree is cached and fresh. */
export async function isRegionsCached(ttlMs = MASTER_DATA_TTL_MS) {
    const db = await dbPromise;
    const meta = await db.get(META_STORE, "regions_data");

    if (!meta?.cached_at) return false;

    return Date.now() - Date.parse(meta.cached_at) < ttlMs;
}

/**
 * Region options for one cascade level, read from the offline cache.
 * `parentCode` filters the next level (city→province, district→city, …).
 */
export async function getCachedRegions(level, parentCode = null) {
    const db = await dbPromise;
    const rows = await db.getAll("_regions");

    return rows
        .filter((row) => row.level === level)
        .filter((row) => (parentCode == null ? true : row.parent_code === parentCode))
        .sort((a, b) => a.name.localeCompare(b.name, "id"));
}

/* --- offline cart -------------------------------------------------- */

/**
 * The offline cart mirrors the server cart shape closely enough for the
 * existing POS components: `{ id, qty, price, product, modifiers, note }`.
 * `id` is a client-generated negative-safe string so it never collides with
 * server cart ids after the queue flushes.
 */
export async function getOfflineCart() {
    const db = await dbPromise;
    const rows = await db.getAll(OFFLINE_CART_STORE);

    return rows.sort((a, b) => (a.added_at ?? "").localeCompare(b.added_at ?? ""));
}

export async function putOfflineCartItems(items) {
    const db = await dbPromise;
    const tx = db.transaction(OFFLINE_CART_STORE, "readwrite");

    await tx.store.clear();
    for (const item of items) {
        await tx.store.put(item);
    }

    await tx.done;
}

export async function clearOfflineCart() {
    const db = await dbPromise;
    await db.clear(OFFLINE_CART_STORE);
}
