// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";

vi.mock("@inertiajs/react", () => ({
    router: { post: vi.fn(), patch: vi.fn(), delete: vi.fn(), get: vi.fn(), reload: vi.fn() },
}));

vi.mock("react-hot-toast", () => ({
    default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/Hooks/useBarcodeScanner", () => ({ default: vi.fn() }));

import type { OfflineCartLine } from "../posMath";

const cartStore = new Map<string, OfflineCartLine>();

vi.mock("@/Utils/offlineDb", () => ({
    getOfflineCart: vi.fn(() => Promise.resolve([...cartStore.values()])),
    putOfflineCartItems: vi.fn((items: OfflineCartLine[]) => {
        cartStore.clear();
        for (const item of items) cartStore.set(item.id, item);

        return Promise.resolve();
    }),
    clearOfflineCart: vi.fn(() => {
        cartStore.clear();

        return Promise.resolve();
    }),
}));

import useOfflineCartFlow from "./useOfflineCartFlow";

const product = {
    id: 7,
    title: "Kopi Susu",
    sell_price: 18000,
    stock: 10,
    track_stock: true,
    barcode: "KOPI-7",
    has_modifiers: false,
    units: [],
    modifier_groups: [],
};

function persistedLine(overrides: Partial<OfflineCartLine> = {}): OfflineCartLine {
    return {
        id: "offline-7|base|-|",
        qty: 2,
        price: 36000,
        unit_price: 18000,
        product: { id: 7, title: "Kopi Susu", image: null, sell_price: 18000 },
        product_id: 7,
        unit_id: null,
        unit: null,
        modifiers: [],
        note: null,
        added_at: new Date().toISOString(),
        ...overrides,
    };
}

describe("useOfflineCartFlow", () => {
    beforeEach(() => {
        cartStore.clear();
        // ziggy route() is a global helper typed by the project; the test only
        // needs it to exist.
        globalThis.route = ((name: string) => `/route/${name}`) as typeof route;
    });

    it("adds a product to the offline cart with the right total", async () => {
        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [product], enabled: true })
        );

        await waitFor(() => expect(result.current.loaded).toBe(true));

        act(() => {
            result.current.handleAddToCart(product);
        });

        await waitFor(() => expect(result.current.cart).toHaveLength(1));
        expect(result.current.cart[0]).toMatchObject({
            qty: 1,
            unit_price: 18000,
            price: 18000,
            product: { id: 7, title: "Kopi Susu" },
        });
        expect(result.current.cartCount).toBe(1);
        expect(result.current.subtotal).toBe(18000);
    });

    it("merges a repeat add into the same line", async () => {
        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [product], enabled: true })
        );

        await waitFor(() => expect(result.current.loaded).toBe(true));

        act(() => {
            result.current.handleAddToCart(product);
            result.current.handleAddToCart(product);
        });

        await waitFor(() => expect(result.current.cart).toHaveLength(1));
        expect(result.current.cart[0].qty).toBe(2);
        expect(result.current.subtotal).toBe(36000);
    });

    it("rejects an out-of-stock product", async () => {
        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [{ ...product, stock: 0 }], enabled: true })
        );

        await waitFor(() => expect(result.current.loaded).toBe(true));

        act(() => {
            result.current.handleAddToCart({ ...product, stock: 0 });
        });

        expect(result.current.cart).toHaveLength(0);
    });

    it("updates and removes lines", async () => {
        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [product], enabled: true })
        );

        await waitFor(() => expect(result.current.loaded).toBe(true));

        act(() => {
            result.current.handleAddToCart(product);
        });

        await waitFor(() => expect(result.current.cart).toHaveLength(1));

        const lineId = result.current.cart[0].id;

        act(() => {
            result.current.handleUpdateQty(lineId, 3);
        });
        expect(result.current.subtotal).toBe(54000);

        act(() => {
            result.current.handleRemoveFromCart(lineId);
        });
        expect(result.current.cart).toHaveLength(0);
    });

    it("loads a persisted offline cart on mount", async () => {
        cartStore.set("offline-7|base|-|", persistedLine());

        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [product], enabled: true })
        );

        await waitFor(() => expect(result.current.loaded).toBe(true));
        await waitFor(() => expect(result.current.cart).toHaveLength(1));
        expect(result.current.cart[0].qty).toBe(2);
        expect(result.current.subtotal).toBe(36000);
    });

    it("stays inert while disabled (online): no hydration, empty cart", async () => {
        cartStore.set("offline-7|base|-|", persistedLine());

        const { result } = renderHook(() =>
            useOfflineCartFlow({ products: [product], enabled: false })
        );

        // The load effect is gated on `enabled`, so nothing hydrates.
        expect(result.current.loaded).toBe(false);
        expect(result.current.cart).toHaveLength(0);
    });
});