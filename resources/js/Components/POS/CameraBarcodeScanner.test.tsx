import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CameraBarcodeScanner from './CameraBarcodeScanner';

const startMock = vi.fn().mockResolvedValue(null);
const stopMock = vi.fn().mockResolvedValue(undefined);

vi.mock('html5-qrcode', () => ({
    Html5Qrcode: vi.fn(function (this: { start: typeof startMock; stop: typeof stopMock }) {
        this.start = startMock;
        this.stop = stopMock;
    }),
    Html5QrcodeSupportedFormats: {
        EAN_13: 'EAN_13',
        EAN_8: 'EAN_8',
        CODE_128: 'CODE_128',
        CODE_39: 'CODE_39',
        UPC_A: 'UPC_A',
        QR_CODE: 'QR_CODE',
    },
}));

let lastScanHandler: ((decoded: string) => void) | null = null;

beforeEach(() => {
    startMock.mockClear();
    stopMock.mockClear();
    startMock.mockImplementation(
        (_device, _config, success) => {
            lastScanHandler = success as (decoded: string) => void;
            return Promise.resolve(null);
        },
    );
});

describe('CameraBarcodeScanner', () => {
    it('opens the camera only when the trigger button is clicked', async () => {
        const onScan = vi.fn();
        render(<CameraBarcodeScanner onScan={onScan} />);

        expect(screen.getByRole('button', { name: /Scan Kamera/i })).toBeInTheDocument();
        expect(startMock).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: /Scan Kamera/i }));

        await screen.findByText(/Arahkan barcode/i);
        expect(startMock).toHaveBeenCalled();
    });

    it('fires onScan with the decoded barcode when a code is detected', async () => {
        const onScan = vi.fn();
        render(<CameraBarcodeScanner onScan={onScan} />);

        fireEvent.click(screen.getByRole('button', { name: /Scan Kamera/i }));
        await screen.findByText(/Arahkan barcode/i);

        lastScanHandler?.('8991234567890');

        expect(onScan).toHaveBeenCalledWith('8991234567890');
    });

    it('shows a friendly message when camera permission is denied', async () => {
        startMock.mockImplementationOnce(() =>
            Promise.reject({ name: 'NotAllowedError' }),
        );
        const onScan = vi.fn();
        render(<CameraBarcodeScanner onScan={onScan} />);

        fireEvent.click(screen.getByRole('button', { name: /Scan Kamera/i }));

        await screen.findByText(/Izin kamera ditolak/i);
    });

    it('shows a friendly message when the camera cannot be opened', async () => {
        startMock.mockImplementationOnce(() => Promise.reject({ name: 'NotReadableError' }));
        const onScan = vi.fn();
        render(<CameraBarcodeScanner onScan={onScan} />);

        fireEvent.click(screen.getByRole('button', { name: /Scan Kamera/i }));

        await screen.findByText(/Kamera tidak dapat dibuka/i);
    });

    it('stops the camera when the modal closes', async () => {
        const onScan = vi.fn();
        const { unmount } = render(<CameraBarcodeScanner onScan={onScan} />);

        fireEvent.click(screen.getByRole('button', { name: /Scan Kamera/i }));
        await screen.findByText(/Arahkan barcode/i);

        unmount();

        expect(stopMock).toHaveBeenCalled();
    });
});