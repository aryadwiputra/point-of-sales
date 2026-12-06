import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { IconBackspace, IconCheck } from "@tabler/icons-react";
import Button, { IconButton } from "@/Components/UI/Button";
import Modal from "@/Components/UI/Modal";

/**
 * Numpad Modal for POS - Touch-friendly number input
 *
 * @param {boolean} isOpen - Controls modal visibility
 * @param {function} onClose - Called when modal should close
 * @param {function} onConfirm - Called with the final value when confirmed
 * @param {string} title - Modal title (e.g., "Jumlah Bayar", "Quantity")
 * @param {number} initialValue - Starting value
 * @param {number} minValue - Minimum allowed value
 * @param {number} maxValue - Maximum allowed value
 * @param {boolean} isCurrency - If true, formats as currency
 */
export default function NumpadModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    initialValue = 0,
    minValue = 0,
    maxValue = 999999999,
    isCurrency = false,
}) {
    const { t } = useTranslation();
    const effectiveTitle = title ?? t("transactions.numpadTitle");
    const [value, setValue] = useState(String(initialValue || ""));

    // Reset value when modal opens
    useEffect(() => {
        if (isOpen) {
            setValue(String(initialValue || ""));
        }
    }, [isOpen, initialValue]);

    const handleDigit = useCallback(
        (digit) => {
            setValue((prev) => {
                const newValue = prev === "0" ? digit : prev + digit;
                const numValue = parseInt(newValue, 10);
                if (numValue > maxValue) return prev;
                return newValue;
            });
        },
        [maxValue]
    );

    const handleBackspace = useCallback(() => {
        setValue((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
    }, []);

    const handleClear = useCallback(() => {
        setValue("0");
    }, []);

    const handleConfirm = useCallback(() => {
        const numValue = parseInt(value, 10) || 0;
        if (numValue >= minValue && numValue <= maxValue) {
            onConfirm(numValue);
            onClose();
        }
    }, [value, minValue, maxValue, onConfirm, onClose]);

    // Keyboard support
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key >= "0" && e.key <= "9") {
                handleDigit(e.key);
            } else if (e.key === "Backspace") {
                handleBackspace();
            } else if (e.key === "Enter") {
                handleConfirm();
            } else if (e.key === "Escape") {
                onClose();
            } else if (e.key === "c" || e.key === "C") {
                handleClear();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, value, handleDigit, handleBackspace, handleConfirm, handleClear, onClose]);

    const handleQuickAmount = useCallback(
        (amount) => {
            const current = parseInt(value, 10) || 0;
            const newValue = current + amount;
            if (newValue <= maxValue) {
                setValue(String(newValue));
            }
        },
        [value, maxValue]
    );

    const formatDisplay = (val) => {
        const num = parseInt(val, 10) || 0;
        if (isCurrency) {
            return new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                minimumFractionDigits: 0,
            }).format(num);
        }
        return num.toLocaleString("id-ID");
    };

    if (!isOpen) return null;

    const numValue = parseInt(value, 10) || 0;
    const isValid = numValue >= minValue && numValue <= maxValue;

    return (
        <Modal open={isOpen} onClose={onClose} title={effectiveTitle} size="sm">
            <div className="space-y-4">
                <div className="rounded-xl bg-slate-50 px-4 py-5 dark:bg-slate-800/50">
                    <div className="text-right">
                        <p className="text-3xl font-bold text-slate-900 dark:text-white font-mono">
                            {formatDisplay(value)}
                        </p>
                    </div>
                </div>

                {isCurrency && (
                    <div className="grid grid-cols-4 gap-2">
                        {[10000, 20000, 50000, 100000].map((amount) => (
                            <Button
                                key={amount}
                                variant="secondary"
                                size="sm"
                                onClick={() => handleQuickAmount(amount)}
                                className="bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-400"
                            >
                                +{amount / 1000}rb
                            </Button>
                        ))}
                    </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                        <Button
                            key={num}
                            variant="secondary"
                            onClick={() => handleDigit(String(num))}
                            className="h-14 text-2xl font-semibold"
                        >
                            {num}
                        </Button>
                    ))}

                    <Button
                        variant="secondary"
                        onClick={handleClear}
                        className="h-14 bg-warning-100 text-sm font-semibold text-warning-700 hover:bg-warning-200 dark:bg-warning-900/50 dark:text-warning-400"
                    >
                        C
                    </Button>

                    <Button
                        variant="secondary"
                        onClick={() => handleDigit("0")}
                        className="h-14 text-2xl font-semibold"
                    >
                        0
                    </Button>

                    <IconButton
                        label={t("transactions.clearDigit")}
                        variant="secondary"
                        onClick={handleBackspace}
                        className="h-14 w-full"
                    >
                        <IconBackspace size={24} />
                    </IconButton>
                </div>

                <Button
                    fullWidth
                    size="lg"
                    onClick={handleConfirm}
                    disabled={!isValid}
                    className="h-14 text-lg font-semibold"
                >
                    <IconCheck size={22} />
                    Konfirmasi
                </Button>
            </div>
        </Modal>
    );
}