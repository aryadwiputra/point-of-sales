import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { useTranslation } from "react-i18next";
import { IconBarcode } from "@tabler/icons-react";
import Button from "@/Components/UI/Button";
import Modal from "@/Components/UI/Modal";

/**
 * Camera barcode scanner for POS.
 *
 * Uses `html5-qrcode` to decode barcodes from the rear camera. The scanner
 * only starts when the modal opens (permission prompt is triggered then) and
 * stops when it closes. Each successful decode fires `onScan` — the same
 * handler the keyboard-wedge scanner uses.
 */
export default function CameraBarcodeScanner({ onScan }: { onScan: (barcode: string) => void }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const scannerRef = useRef<Html5Qrcode | null>(null);
    const regionRef = useRef<HTMLDivElement>(null);

    const stop = useCallback(() => {
        const scanner = scannerRef.current;
        scannerRef.current = null;
        if (scanner) {
            scanner.stop().catch(() => undefined);
        }
    }, []);

    const start = useCallback(() => {
        if (!regionRef.current || scannerRef.current) return;

        setError(null);

        const scanner = new Html5Qrcode("camera-scanner-region", {
            verbose: false,
            formatsToSupport: [
                Html5QrcodeSupportedFormats.EAN_13,
                Html5QrcodeSupportedFormats.EAN_8,
                Html5QrcodeSupportedFormats.CODE_128,
                Html5QrcodeSupportedFormats.CODE_39,
                Html5QrcodeSupportedFormats.UPC_A,
                Html5QrcodeSupportedFormats.QR_CODE,
            ],
        });
        scannerRef.current = scanner;

        scanner
            .start(
                { facingMode: "environment" },
                {
                    fps: 10,
                    qrbox: { width: 260, height: 160 },
                },
                (decodedText) => {
                    onScan(decodedText);
                    setOpen(false);
                },
                () => undefined,
            )
            .catch((err) => {
                scannerRef.current = null;
                setError(
                    err?.name === "NotAllowedError"
                        ? t("pos.cameraPermissionDenied")
                        : t("pos.cameraError"),
                );
            });
    }, [onScan, t]);

    useEffect(() => {
        return () => stop();
    }, [stop]);

    const handleOpen = () => {
        setOpen(true);
        setError(null);
        // Wait for the modal region to mount before starting the camera.
        requestAnimationFrame(() => start());
    };

    const handleClose = () => {
        setOpen(false);
        stop();
        setError(null);
    };

    return (
        <>
            <Button variant="secondary" size="sm" onClick={handleOpen}>
                <IconBarcode size={18} />
                {t("pos.scanWithCamera")}
            </Button>

            <Modal open={open} onClose={handleClose} title={t("pos.scanWithCamera")} size="md">
                <div className="space-y-3">
                    <div
                        id="camera-scanner-region"
                        ref={regionRef}
                        className="w-full overflow-hidden rounded-xl bg-slate-900 min-h-40 flex items-center justify-center"
                    />
                    {error && (
                        <p className="text-sm text-danger-500 text-center">{error}</p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                        {t("pos.cameraHint")}
                    </p>
                </div>
            </Modal>
        </>
    );
}