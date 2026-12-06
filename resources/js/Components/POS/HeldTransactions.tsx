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
import { useTranslation } from "react-i18next";
import { formatCurrency } from "@/Utils/format";

/**
 * HeldTransactions - Compact badge with expandable panel
 * Takes minimal space when collapsed, expands to show list with max height
 */
export default function HeldTransactions({
    heldCarts = [],
    hasActiveCart = false,
}) {
    const { t } = useTranslation();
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
                t("transactions.resolveActiveFirst")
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
                    toast.success(t("transactions.resumeSuccess"));
                    setResumingId(null);
                    setIsExpanded(false);
                },
                onError: (errors) => {
                    toast.error(
                        errors.message || t("transactions.resumeFailed")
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
                toast.success(t("transactions.deleteSuccess"));
                setDeletingId(null);
                setConfirmingHold(null);
            },
            onError: () => {
                toast.error(t("transactions.deleteFailed"));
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
                className="justify-between rounded-none border-b border-warning-200 bg-warning-50 px-3 py-2 hover:bg-warning-100 dark:border-warning-800/50 dark:bg-warning-950/30 dark:hover:bg-warning-900/40"
            >
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-warning-500 flex items-center justify-center text-white text-xs font-bold">
                        {heldCarts.length}
                    </div>
                    <span className="text-sm font-medium text-warning-700 dark:text-warning-300">
                        {t("transactions.heldTransactions")}
                    </span>
                    <span className="text-xs text-warning-600 dark:text-warning-400">
                        • {formatCurrency(totalHeldAmount)}
                    </span>
                </div>
                <IconChevronDown size={16} className="text-warning-600" />
            </Button>
        );
    } else {
        content = (
            <div className="border-b border-warning-200 dark:border-warning-800/50 bg-warning-50 dark:bg-warning-950/30">
                {/* Header */}
                <div className="flex items-center justify-between px-3 py-2 border-b border-warning-200/50 dark:border-warning-800/30">
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-warning-500 flex items-center justify-center text-white text-xs font-bold">
                            {heldCarts.length}
                        </div>
                        <span className="text-sm font-medium text-warning-700 dark:text-warning-300">
                            {t("transactions.heldTransactions")}
                        </span>
                    </div>
                    <IconButton
                        label={t("transactions.closeHoldList")}
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsExpanded(false)}
                        className="text-warning-600 hover:bg-warning-200 dark:hover:bg-warning-900/50"
                    >
                        <IconChevronUp size={16} />
                    </IconButton>
                </div>

                {/* List with max height - won't take over cart space */}
                <div className="max-h-[140px] overflow-y-auto">
                    {heldCarts.map((hold) => (
                        <div
                            key={hold.hold_id}
                            className="px-3 py-2 border-b border-warning-100/50 dark:border-warning-900/30 last:border-0 flex items-center justify-between gap-2"
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-warning-800 dark:text-warning-200 truncate">
                                    {hold.label}
                                </p>
                                <p className="text-xs text-warning-600 dark:text-warning-400">
                                    {t("transactions.heldItemCount", { count: hold.items_count })} •{" "}
                                    {formatCurrency(hold.total)}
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
                                    className="bg-warning-500 text-white hover:bg-warning-600"
                                    title={
                                        hasActiveCart
                                            ? t("transactions.heldEmpty")
                                            : t("transactions.resume")
                                    }
                                >
                                    {resumingId === hold.hold_id ? (
                                        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <IconPlayerPlay size={12} />
                                    )}
                                </Button>
                                <IconButton
                                    label={t("transactions.deleteHeld", { label: hold.label ?? t("transactions.product") })}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(hold)}
                                    disabled={deletingId === hold.hold_id}
                                    className="text-warning-600 hover:bg-warning-200 dark:hover:bg-warning-900/50"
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
                title={t("transactions.heldDelete")}
                description={t("transactions.heldDeleteDesc")}
            />
        </>
    );
}

/**
 * HoldButton - Compact button to hold current transaction
 */
export function HoldButton({ hasItems = false, onHold, isHolding = false }) {
    const { t } = useTranslation();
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
                    placeholder={t("transactions.labelOptional")}
                    aria-label={t("transactions.labelHeld")}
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
                    className="bg-warning-500 text-white hover:bg-warning-600"
                >
                    {isHolding ? "..." : t("common.buttons.confirm")}
                </Button>
                <IconButton
                    label={t("transactions.cancelHold")}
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
            className="border border-dashed border-warning-400 py-2 text-xs text-warning-600 hover:bg-warning-50 dark:border-warning-700 dark:text-warning-400 dark:hover:bg-warning-950/30"
        >
            <IconClock size={14} />
            {t("transactions.hold")}
        </Button>
    );
}