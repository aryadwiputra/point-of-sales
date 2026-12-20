// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import OfflineQueuePanel from "./OfflineQueuePanel";

const products = [
    { id: 1, title: "Espresso" },
    { id: 2, title: "Cappuccino" },
];

function record(overrides = {}) {
    return {
        id: 10,
        status: "failed",
        attempts: 1,
        last_error: "Shift kasir belum dibuka.",
        data: {
            items: [{ product_id: 1, qty: 2 }],
            grand_total: 36000,
        },
        ...overrides,
    };
}

function summary(overrides = {}) {
    return {
        pending: 0,
        syncing: 0,
        failed: 1,
        conflict: 0,
        total: 1,
        exhausted: 0,
        lastSyncedAt: null,
        ...overrides,
    };
}

describe("OfflineQueuePanel", () => {
    it("renders nothing when the queue is empty", () => {
        const { container } = render(
            <OfflineQueuePanel
                queueSummary={summary({ total: 0, failed: 0 })}
                queueRecords={[]}
                products={products}
                onRetry={vi.fn()}
                onDiscard={vi.fn()}
                onOverrideQty={vi.fn()}
                onFlush={vi.fn()}
            />
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("shows the summary badges and the record description", () => {
        render(
            <OfflineQueuePanel
                queueSummary={summary()}
                queueRecords={[record()]}
                products={products}
                onRetry={vi.fn()}
                onDiscard={vi.fn()}
                onOverrideQty={vi.fn()}
                onFlush={vi.fn()}
            />
        );

        expect(screen.getByText("Antrean Sinkronisasi")).toBeInTheDocument();
        expect(screen.getByText(/gagal/)).toBeInTheDocument();
        expect(screen.getByText("Espresso")).toBeInTheDocument();
        expect(screen.getByText(/Shift kasir belum dibuka/)).toBeInTheDocument();
    });

    it("retries a failed record", () => {
        const onRetry = vi.fn();
        render(
            <OfflineQueuePanel
                queueSummary={summary()}
                queueRecords={[record()]}
                products={products}
                onRetry={onRetry}
                onDiscard={vi.fn()}
                onOverrideQty={vi.fn()}
                onFlush={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: /Coba lagi/ }));
        expect(onRetry).toHaveBeenCalledWith(10);
    });

    it("opens the override dialog and applies a new qty on a conflict", () => {
        const onOverrideQty = vi.fn();
        render(
            <OfflineQueuePanel
                queueSummary={summary({ failed: 0, conflict: 1, total: 1 })}
                queueRecords={[
                    record({ status: "conflict", last_error: "Stok tidak cukup." }),
                ]}
                products={products}
                onRetry={vi.fn()}
                onDiscard={vi.fn()}
                onOverrideQty={onOverrideQty}
                onFlush={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: /Ubah qty/ }));

        const input = screen.getByRole("spinbutton");
        fireEvent.change(input, { target: { value: "5" } });
        fireEvent.click(screen.getByRole("button", { name: /Terapkan/ }));

        expect(onOverrideQty).toHaveBeenCalledWith(10, 5);
    });

    it("discards a conflicting record", () => {
        const onDiscard = vi.fn();
        render(
            <OfflineQueuePanel
                queueSummary={summary({ failed: 0, conflict: 1, total: 1 })}
                queueRecords={[record({ status: "conflict" })]}
                products={products}
                onRetry={vi.fn()}
                onDiscard={onDiscard}
                onOverrideQty={vi.fn()}
                onFlush={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole("button", { name: /Buang/ }));
        expect(onDiscard).toHaveBeenCalledWith(10);
    });
});