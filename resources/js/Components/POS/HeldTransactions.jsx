import { useState } from "react";
import { router } from "@inertiajs/react";
import {
    IconClock,
    IconPlayerPlay,
    IconTrash,
    IconChevronDown,
    IconChevronUp,
    IconX,
} from "@tabler/icons-react";
import Button, { IconButton } from "@/Components/UI/Button";
import ConfirmDialog from "@/Components/UI/ConfirmDialog";
import Input from "@/Components/UI/Input";
import toast from "react-hot-toast";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

/**
 * HeldTransactions - Compact badge with expandable panel
 * Takes minimal space when collapsed, expands to show list with max height
 */
export default function HeldTransactions({
    heldCarts = [],
    hasActiveCart = false,
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [resumingId, setResumingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [confirmingHold, setConfirmingHold] = useState(null);

    if (!heldCarts || heldCarts.length === 0) {
        return null;
    }

    const handleResume = (holdId) => {
        if (hasActiveCart) {
            toast.error(
                "Selesaikan atau tahan transaksi aktif terlebih dahulu"
            );
            return;
        }

        setResumingId(holdId);

        router.post(
            route("transactions.resume", holdId),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Transaksi dilanjutkan");
                    setResumingId(null);
                    setIsExpanded(false);
                },
                onError: (errors) => {
                    toast.error(
                        errors.message || "Gagal melanjutkan transaksi"
                    );
                    setResumingId(null);
                },
            }
        );
    };

    const handleDelete = (hold) => {
        setConfirmingHold(hold);
    };

    const confirmDelete = () => {
        if (!confirmingHold) return;

        setDeletingId(confirmingHold.hold_id);

        router.delete(route("transactions.clearHold", confirmingHold.hold_id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success("Transaksi dihapus");
                setDeletingId(null);
                setConfirmingHold(null);
            },
            onError: () => {
                toast.error("Gagal menghapus transaksi");
                setDeletingId(null);
                setConfirmingHold(null);
            },
        });
    };

    const totalHeldAmount = heldCarts.reduce(
        (sum, h) => sum + Number(h.total || 0),
        0
    );

    let content;

    if (!isExpanded) {
        content = (
            <Button
                variant="ghost"
                fullWidth
                onClick={() => setIsExpanded(true)}
                className="justify-between rounded-none border-b border-amber-200 bg-amber-50 px-3 py-2 hover:bg-amber-100 dark:border-amber-800/50 dark:bg-amber-950/30 dark:hover:bg-amber-900/40"
            >
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-amber-500 flex items-center justify-center text-white text-xs font-bold">
                        {heldCarts.length}
                    </div>
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                        Transaksi Ditahan
                    </span>
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                        • {formatPrice(totalHeldAmount)}
                    </span>
                </div>
                <IconChevronDown size={16} className="text-amber-600" />
            </Button>
        );
    } else {
        content = (
            <div className="border-b border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/30">
                {/* Header */}
                <div className="flex items-center justify-between px-3 py-2 border-b border-amber-200/50 dark:border-amber-800/30">
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-amber-500 flex items-center justify-center text-white text-xs font-bold">
                            {heldCarts.length}
                        </div>
                        <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                            Transaksi Ditahan
                        </span>
                    </div>
                    <IconButton
                        label="Tutup daftar transaksi ditahan"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsExpanded(false)}
                        className="text-amber-600 hover:bg-amber-200 dark:hover:bg-amber-900/50"
                    >
                        <IconChevronUp size={16} />
                    </IconButton>
                </div>

                {/* List with max height - won't take over cart space */}
                <div className="max-h-[140px] overflow-y-auto">
                    {heldCarts.map((hold) => (
                        <div
                            key={hold.hold_id}
                            className="px-3 py-2 border-b border-amber-100/50 dark:border-amber-900/30 last:border-0 flex items-center justify-between gap-2"
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-amber-800 dark:text-amber-200 truncate">
                                    {hold.label}
                                </p>
                                <p className="text-xs text-amber-600 dark:text-amber-400">
                                    {hold.items_count} item •{" "}
                                    {formatPrice(hold.total)}
                                </p>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => handleResume(hold.hold_id)}
                                    disabled={
                                        resumingId === hold.hold_id || hasActiveCart
                                    }
                                    className="bg-amber-500 text-white hover:bg-amber-600"
                                    title={
                                        hasActiveCart
                                            ? "Kosongkan keranjang dulu"
                                            : "Lanjutkan"
                                    }
                                >
                                    {resumingId === hold.hold_id ? (
                                        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <IconPlayerPlay size={12} />
                                    )}
                                </Button>
                                <IconButton
                                    label={`Hapus ${hold.label ?? "transaksi"}`}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(hold)}
                                    disabled={deletingId === hold.hold_id}
                                    className="text-amber-600 hover:bg-amber-200 dark:hover:bg-amber-900/50"
                                >
                                    <IconTrash size={12} />
                                </IconButton>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <>
            {content}
            <ConfirmDialog
                open={Boolean(confirmingHold)}
                onClose={() => setConfirmingHold(null)}
                onConfirm={confirmDelete}
                title="Hapus Transaksi Ditahan"
                description="Hapus transaksi yang ditahan ini?"
            />
        </>
    );
}

/**
 * HoldButton - Compact button to hold current transaction
 */
export function HoldButton({ hasItems = false, onHold, isHolding = false }) {
    const [showLabelInput, setShowLabelInput] = useState(false);
    const [label, setLabel] = useState("");

    const handleHold = () => {
        onHold(label || null);
        setLabel("");
        setShowLabelInput(false);
    };

    if (!hasItems) return null;

    if (showLabelInput) {
        return (
            <div className="flex gap-2">
                <Input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Label (opsional)"
                    aria-label="Label transaksi ditahan"
                    className="h-8 flex-1 px-3"
                    autoFocus
                    onKeyDown={(e) => {
                        if (e.key === "Enter") handleHold();
                        if (e.key === "Escape") setShowLabelInput(false);
                    }}
                />
                <Button
                    size="sm"
                    onClick={handleHold}
                    disabled={isHolding}
                    className="bg-amber-500 text-white hover:bg-amber-600"
                >
                    {isHolding ? "..." : "OK"}
                </Button>
                <IconButton
                    label="Batal tahan transaksi"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowLabelInput(false)}
                >
                    <IconX size={14} className="text-slate-500" />
                </IconButton>
            </div>
        );
    }

    return (
        <Button
            variant="secondary"
            fullWidth
            onClick={() => setShowLabelInput(true)}
            className="border border-dashed border-amber-400 py-2 text-xs text-amber-600 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/30"
        >
            <IconClock size={14} />
            Tahan
        </Button>
    );
}