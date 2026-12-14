# Mobile POS / PWA

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Akses POS dari tablet/handphone dengan barcode scanner via kamera, install ke home screen, dan fullscreen mode.

## Fitur Saat Ini

### Barcode Scanner (keyboard wedge)
- Hook `resources/js/Hooks/useBarcodeScanner.ts` menangkap ketikan scanner-gun di POS
  (Enter sebagai terminator), dipakai `usePosCart.ts` untuk auto-cari produk.
- **Belum ada scanner kamera** di kode saat ini: `html5-qrcode` masih terdaftar sebagai
  dependency (`package.json`) tapi tidak diimpor di mana pun, dan komponen
  `Components/POS/BarcodeScanner.tsx` sudah dihapus (dipin oleh
  `resources/js/architecture.test.ts` sebagai "removed dead files").

### Progressive Web App (PWA)
- `manifest.json` — name, icons, display standalone, theme color
- `sw.js` — service worker untuk cache asset + API master data
- Theme-color meta tag
- Install prompt ke home screen (Android Chrome)
- Support offline; **master data network-first** di service worker (`public/sw.js`), cache-first hanya untuk asset build ber-hash
- Offline checkout: transaksi yang sudah disiapkan diantrekan di IndexedDB (`pending_transactions`) lalu tersinkron otomatis saat koneksi kembali (`Utils/offlineDb.ts`, endpoint `POST /api/v1/pos/transactions/sync`)
- Penambahan produk baru ke cart saat offline tetap terbatas karena cart utama berbasis server

### Fullscreen Mode
- Tombol fullscreen di header POS
- Sembunyikan browser chrome
- Toggle masuk/keluar fullscreen

### Touch Optimization
- Semua interactive element: `min-h-touch` (44px) dan `min-w-touch`
- Gap aman antar tombol
- Layout responsive untuk tablet landscape

## File Terkait

| File | Fungsi |
|------|--------|
| `resources/js/Components/POS/BarcodeScanner.tsx` | Camera scanner component |
| `public/manifest.json` | PWA manifest |
| `public/sw.js` | Service worker |
| `resources/js/app.tsx` | SW registration |
| `resources/js/Layouts/POSLayout.tsx` | Fullscreen toggle |
| `resources/js/Context/OnlineStatusContext.tsx` | Online/offline detection |

## Cara Pakai

### Barcode Scanner
1. Fokus ke kolom pencarian/scan di POS
2. Tembak barcode dengan scanner-gun (input masuk sebagai teks + Enter)
3. Produk dengan barcode itu langsung dicari dan masuk cart
4. Scanner kamera belum tersedia — pasang `html5-qrcode` bila dibutuhkan lagi

### PWA Install
1. Buka aplikasi di Chrome Android
2. Muncul prompt "Add to Home Screen"
3. Install — aplikasi terbuka tanpa browser chrome

### Fullscreen
1. Klik ikon fullscreen di header POS
2. Browser masuk mode fullscreen
3. Klik lagi untuk keluar
