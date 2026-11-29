import Button from "@/Components/UI/Button";
import {
    IconArrowBackUp,
    IconCheck,
    IconClock,
    IconPlayerPlay,
} from "@tabler/icons-react";

const ORDER_TYPE_LABELS = {
    dine_in: "Dine-in",
    takeaway: "Takeaway",
    delivery: "Delivery",
};

function elapsedLabel(iso, now) {
    if (!iso) {
        return "-";
    }

    const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

    if (minutes < 60) {
        return `${minutes} mnt`;
    }

    return `${Math.floor(minutes / 60)} jam ${minutes % 60} mnt`;
}

function ItemActions({ item, busy, onItemStatus }) {
    if (item.status === "queued") {
        return (
            <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => onItemStatus(item.id, "cooking")}
            >
                <IconPlayerPlay size={14} strokeWidth={2} />
                Mulai
            </Button>
        );
    }

    if (item.status === "cooking") {
        return (
            <div className="flex flex-wrap gap-1">
                <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() => onItemStatus(item.id, "ready")}
                >
                    <IconCheck size={14} strokeWidth={2} />
                    Siap
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => onItemStatus(item.id, "queued")}
                >
                    <IconArrowBackUp size={14} strokeWidth={2} />
                    Antre
                </Button>
            </div>
        );
    }

    if (item.status === "ready") {
        return (
            <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => onItemStatus(item.id, "cooking")}
            >
                <IconArrowBackUp size={14} strokeWidth={2} />
                Masak lagi
            </Button>
        );
    }

    return null;
}

export default function TicketCard({
    ticket,
    now,
    busy,
    onItemStatus,
    onTicketCooking,
    onTicketReady,
    onTicketClear,
}) {
    const activeItems = (ticket.items ?? []).filter((item) => item.status !== "cancelled");
    const hasQueued = activeItems.some((item) => item.status === "queued");
    const hasInProgress = activeItems.some((item) => ["queued", "cooking"].includes(item.status));
    const isReady = ticket.status === "ready";
    const orderLabel = ticket.table_label || ORDER_TYPE_LABELS[ticket.order_type] || ticket.order_type;

    return (
        <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <header className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">#{ticket.id}</p>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{orderLabel}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {ticket.station?.name}
                </span>
            </header>

            <div className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <IconClock size={14} strokeWidth={1.8} />
                <span>{elapsedLabel(ticket.placed_at, now)}</span>
            </div>

            <ul className="mt-3 space-y-2">
                {activeItems.map((item) => (
                    <li
                        key={item.id}
                        className={`rounded-lg border p-2 ${
                            item.status === "ready"
                                ? "border-success-200 bg-success-50 dark:border-success-900 dark:bg-success-950/30"
                                : item.status === "cooking"
                                  ? "border-warning-200 bg-warning-50 dark:border-warning-900 dark:bg-warning-950/30"
                                  : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                        }`}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    <span className="text-primary-700 dark:text-primary-300">{item.qty}x</span> {item.product_name}
                                </p>
                                {item.modifiers_text ? (
                                    <p className="text-xs text-slate-600 dark:text-slate-400">{item.modifiers_text}</p>
                                ) : null}
                                {item.note ? (
                                    <p className="text-xs italic text-slate-600 dark:text-slate-400">Catatan: {item.note}</p>
                                ) : null}
                            </div>
                            <ItemActions item={item} busy={busy} onItemStatus={onItemStatus} />
                        </div>
                    </li>
                ))}
            </ul>

            <footer className="mt-3 flex flex-wrap gap-2">
                {hasQueued ? (
                    <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => onTicketCooking(ticket.id)}
                    >
                        Mulai semua
                    </Button>
                ) : null}
                {hasInProgress ? (
                    <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => onTicketReady(ticket.id)}
                    >
                        Siap semua
                    </Button>
                ) : null}
                {isReady ? (
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => onTicketClear(ticket.id)}
                    >
                        Bersihkan
                    </Button>
                ) : null}
            </footer>
        </article>
    );
}