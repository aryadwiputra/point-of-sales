import { describe, expect, it, vi } from "vitest";

// offlineDb opens the IndexedDB store at module load; stub idb so the pure
// backoff helpers can be imported in the default node test environment.
vi.mock("idb", () => ({
    openDB: vi.fn(() => Promise.resolve({})),
}));

import { backoffDelayMs, canAutoRetry, OFFLINE_MAX_ATTEMPTS } from "@/Utils/offlineDb";

describe("offline backoff", () => {
    it("is immediate for a record that never failed", () => {
        expect(backoffDelayMs(0)).toBe(0);
        expect(backoffDelayMs(-1)).toBe(0);
    });

    it("grows exponentially and caps at 10 minutes", () => {
        expect(backoffDelayMs(1)).toBe(30_000);
        expect(backoffDelayMs(2)).toBe(60_000);
        expect(backoffDelayMs(3)).toBe(120_000);
        expect(backoffDelayMs(4)).toBe(240_000);
        expect(backoffDelayMs(5)).toBe(480_000);
        // 960_000 would exceed the cap.
        expect(backoffDelayMs(6)).toBe(600_000);
        expect(backoffDelayMs(20)).toBe(600_000);
    });

    it("exhausts after OFFLINE_MAX_ATTEMPTS", () => {
        expect(OFFLINE_MAX_ATTEMPTS).toBe(8);
    });

    it("canAutoRetry respects the attempt cap and backoff window", () => {
        const now = 1_000_000;

        // Never failed: eligible.
        expect(canAutoRetry({ attempts: 0 }, now)).toBe(true);
        expect(canAutoRetry({ attempts: 2 }, now)).toBe(true);

        // At the cap: exhausted.
        expect(
            canAutoRetry({ attempts: OFFLINE_MAX_ATTEMPTS, next_attempt_at: null }, now)
        ).toBe(false);

        // Still inside the backoff window.
        expect(
            canAutoRetry(
                { attempts: 2, next_attempt_at: new Date(now + 5_000).toISOString() },
                now
            )
        ).toBe(false);

        // Past the backoff window.
        expect(
            canAutoRetry(
                { attempts: 2, next_attempt_at: new Date(now - 5_000).toISOString() },
                now
            )
        ).toBe(true);

        // No next_attempt_at: eligible even when failed.
        expect(canAutoRetry({ attempts: 1, next_attempt_at: null }, now)).toBe(true);
    });
});