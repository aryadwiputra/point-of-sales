// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";
import { renderHook } from "@testing-library/react";

vi.mock("@inertiajs/react", () => ({
    router: {
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
        get: vi.fn(),
        reload: vi.fn(),
    },
}));

vi.mock("react-hot-toast", () => ({
    default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/Hooks/useBarcodeScanner", () => ({ default: vi.fn() }));

import { router } from "@inertiajs/react";
import usePosCart from "./usePosCart";

globalThis.route = ((name: string) => `/route/${name}`) as typeof route;

describe("usePosCart", () => {
    beforeEach(() => {
        (router.post as Mock).mockClear();
    });

    it("exposes handleAddToCart so kartu produk bisa menambah item", () => {
        const { result } = renderHook(() =>
            usePosCart({ products: [], carts: [] })
        );

        expect(typeof result.current.handleAddToCart).toBe("function");
    });

    it("mengirim POST ke route add to cart saat produk dipilih", () => {
        const { result } = renderHook(() =>
            usePosCart({ products: [], carts: [] })
        );

        result.current.handleAddToCart(
            { id: 7, title: "Kopi", sell_price: 15000 },
            null
        );

        expect(router.post).toHaveBeenCalledTimes(1);
        expect((router.post as Mock).mock.calls[0][0]).toBe(
            "/route/transactions.addToCart"
        );
        expect((router.post as Mock).mock.calls[0][1]).toMatchObject({
            product_id: 7,
            qty: 1,
        });
    });
});
