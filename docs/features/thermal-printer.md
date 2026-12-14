# Thermal Printer

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Cetak receipt ke printer thermal (ESC/POS protocol) via WebUSB dari browser (Chromium), atau via TCP/IP jaringan dari server (semua browser + Windows).

## Fitur Saat Ini

### ThermalPrintService (Server-side)
- Generate teks receipt dalam format monospace
- Support 80mm (48 karakter) dan 58mm (32 karakter)
- Format: header toko, invoice info, item list, subtotal, diskon, PPN, total, pembayaran, footer
- Output: plain text (`generateReceiptText`) dan HTML (`generateReceiptHtml`)

### Thermal Print Route
- `GET /dashboard/documents/transactions/{invoice}/print/thermal` — HTML receipt
- Dipakai sebagai fallback browser-print jika printer ESC/POS tidak tersedia atau gagal

### Printer Settings
- Paper size: 80mm / 58mm
- Auto-print toggle (cetak otomatis setelah transaksi)
- **Mode printer**: `usb` (WebUSB) atau `network` (TCP/IP) + host/port per outlet

## ESC/POS WebUSB (Client-side)

Cetak langsung byte ESC/POS ke printer via WebUSB (tanpa dialog print browser):

- Generator byte: `resources/js/Utils/escpos.ts` — `buildReceiptBytes(data, paperSize)` (58mm/80mm, auto cut `GS V`), `drawerKickBytes(pin)` (ESC p untuk buka cash drawer)
- Connector: `requestPrinter()` / `getPrinter()` / `printBytes()` — WebUSB, filter device printer class 7
- Tombol di **Settings > Printer**: Hubungkan Printer, Test Print, Buka Laci (Kick), Putuskan
- Tombol **Thermal** pada halaman struk mencoba ESC/POS terlebih dahulu, lalu membuka dialog print browser jika gagal
- **Auto-print** setelah checkout non-QRIS (jika setting auto-print aktif + printer sudah terhubung + status bukan pending) + drawer kick otomatis untuk pembayaran tunai (`Print.tsx`)
- Perangkat dan endpoint USB disimpan setelah koneksi berhasil agar Test Print dan halaman struk memakai printer yang sama

> **Catatan:** WebUSB hanya tersedia di browser Chromium (Chrome/Edge/Opera) dan butuh gesture pengguna (klik tombol "Hubungkan Printer"). Browser lain, printer yang tidak kompatibel, atau printer yang terputus akan memakai fallback `window.print()` dari tombol Thermal. Auto-print tidak membuka dialog browser secara otomatis.

## Route

| Route | Method | Fungsi |
|-------|--------|--------|
| `pdf.transactions.thermal` | GET | HTML receipt thermal |
| `transactions.print.network` | POST | Cetak receipt via printer jaringan (server-side TCP) |
| `settings.printer` | GET | Halaman settings printer |
| `settings.printer.update` | POST | Simpan settings printer |

## Format Receipt (80mm)

```
            TOKO ANDA
        Jl. Contoh No. 123
        Telp: 021-123456
--------------------------------
No: TRX-XXXXXXXXXX
Tgl: 22/06/2026 14:30
Kasir: Arya
Pelanggan: Umum
--------------------------------
Produk A
2x @ 10.000          20.000
Produk B
1x @ 15.000          15.000
--------------------------------
Subtotal             35.000
PPN                   3.850
--------------------------------
TOTAL                38.850
Tunai                50.000
Kembali              11.150
--------------------------------
        Terima kasih
```

## Catatan

- Print shift X/Z report juga memakai ThermalPrintService (`generateShiftReportText`)

## Mode Printer: USB vs Jaringan

Printer thermal mendukung dua connector, dipilih di **Settings > Printer** (`printer_mode`):

| Mode | Transport | Browser | Catatan |
|---|---|---|---|
| `usb` (default) | WebUSB (`escpos.ts`) | Chromium saja | Butuh gesture "Hubungkan Printer"; fallback `window.print()` |
| `network` | TCP/IP socket server-side (`NetworkPrintService`) | Semua browser + Windows | Printer di host:port (default 9100); dicetak dari server, bukan browser |

### Why network mode

Browser tidak bisa membuka raw TCP, jadi mode jaringan dikirim **server-side**: `POST
/dashboard/transactions/{invoice}/print/network` → `ThermalPrintService::generateReceiptText`
→ `NetworkPrintService::send` (ESC @ + teks + GS V cut) via `fsockopen`. Ini memberi dukungan
Firefox/Safari dan mesin Windows tanpa driver USB.

### Settings

| Key | Default | Fungsi |
|---|---|---|
| `printer_mode` | `usb` | `usb` atau `network` |
| `printer_host` | — | Host/IP printer (wajib saat mode network) |
| `printer_port` | `9100` | Port printer (1–65535) |

Semua per-outlet (`getForOutlet`/`setForOutlet`), terekspos di `SharedProps.printerSettings`
(`mode`/`host`/`port`) dan API `GET/POST /api/v1/settings/printer`.

### Frontend

`escpos.ts` punya `setPrinterMode(mode)`; saat mode `network`, `printReceipt`/`kickDrawer`
meneruskan ke endpoint server (`transactions.print.network`) alih-alih WebUSB. Halaman
`Print.tsx` menyinkronkan mode dari `printerSettings.mode` dan melewati fallback browser-print
hanya untuk mode USB. Tombol connect/test/disconnect hanya tampil saat mode USB.
