<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\Setting;
use Illuminate\Support\Facades\Log;

/**
 * Sends ESC/POS receipt text to a network (TCP/IP) thermal printer.
 *
 * Browser-side escpos.ts covers WebUSB (Chromium). Network mode lets any browser — including
 * Firefox/Safari and Windows machines without a USB printer driver — print by opening a raw
 * TCP socket to the printer's host:port (usually 9100) and writing ESC/POS-wrapped bytes.
 */
class NetworkPrintService
{
    private const ESC = "\x1b";

    private const GS = "\x1d";

    /**
     * Whether a network printer is configured and reachable for the given outlet.
     */
    public function isConfigured(?Outlet $outlet = null): bool
    {
        return $this->mode($outlet) === 'network'
            && filled($this->host($outlet))
            && $this->port($outlet) > 0;
    }

    public function mode(?Outlet $outlet = null): string
    {
        $mode = Setting::getForOutlet('printer_mode', $outlet, 'usb');

        return $mode === 'network' ? 'network' : 'usb';
    }

    public function host(?Outlet $outlet = null): ?string
    {
        $host = Setting::getForOutlet('printer_host', $outlet);

        return filled($host) ? trim((string) $host) : null;
    }

    public function port(?Outlet $outlet = null): int
    {
        return (int) Setting::getForOutlet('printer_port', $outlet, 9100);
    }

    /**
     * Send receipt text to the network printer. Returns true on success.
     *
     * @throws \RuntimeException when the printer is unreachable or the write fails.
     */
    public function send(string $text, ?Outlet $outlet = null, int $timeout = 5): bool
    {
        $host = $this->host($outlet);
        $port = $this->port($outlet);

        if (! $host || $port <= 0) {
            throw new \RuntimeException('Printer jaringan belum dikonfigurasi (host/port kosong).');
        }

        $socket = @fsockopen($host, $port, $errno, $errstr, $timeout);

        if ($socket === false) {
            Log::warning('network_print.connect_failed', [
                'host' => $host,
                'port' => $port,
                'errno' => $errno,
                'error' => $errstr,
            ]);

            throw new \RuntimeException(
                "Gagal terhubung ke printer {$host}:{$port} ({$errstr})."
            );
        }

        stream_set_timeout($socket, $timeout);

        $payload = self::ESC.'@'."\n".$text."\n\n".self::GS.'V'.$this->cutBytes()."\n";

        $written = 0;
        $length = strlen($payload);

        while ($written < $length) {
            $result = @fwrite($socket, substr($payload, $written));

            if ($result === false || $result === 0) {
                fclose($socket);

                throw new \RuntimeException("Gagal mengirim data ke printer {$host}:{$port}.");
            }

            $written += $result;
        }

        fclose($socket);

        return true;
    }

    /**
     * Kick the cash drawer through the network printer (ESC p pulse).
     */
    public function kickDrawer(?Outlet $outlet = null, int $timeout = 5): bool
    {
        $host = $this->host($outlet);
        $port = $this->port($outlet);

        if (! $host || $port <= 0) {
            return false;
        }

        $socket = @fsockopen($host, $port, $errno, $errstr, $timeout);

        if ($socket === false) {
            return false;
        }

        stream_set_timeout($socket, $timeout);
        @fwrite($socket, self::ESC.'p\x00\x19\xfa');
        fclose($socket);

        return true;
    }

    /**
     * Partial-cut bytes after GS V (mode 66 = feed then cut, per ESC/POS convention).
     */
    private function cutBytes(): string
    {
        return 'B\x00';
    }
}
