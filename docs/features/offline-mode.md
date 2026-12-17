# Offline Mode

Offline mode membantu kasir menyelesaikan checkout yang sudah disiapkan ketika koneksi sementara terputus. Fitur ini bukan mode POS penuh tanpa server.

## Perilaku

- Master data tertentu di-cache ke IndexedDB (`products`, `customers`, `pricing` di `Utils/offlineDb.ts`). Service worker memakai **network-first** untuk API master data; cache-first hanya untuk asset build ber-hash (`public/sw.js`).
- Transaksi checkout dimasukkan ke IndexedDB `pending_transactions` ketika offline.
- Queue dikirim ke `POST /api/v1/pos/transactions/sync` saat koneksi kembali.
- `client_uuid` menjaga sinkronisasi tetap idempotent.
- Server tetap menjadi sumber harga dan validasi akhir.

## Batasan

- Cart utama berbasis server, sehingga menambahkan produk baru saat offline terbatas.
- Konflik stok atau perubahan harga diselesaikan oleh validasi server ketika queue flush.
- Split payment kini tersedia saat offline: tenders masuk antrean dalam satu entri offline dan dikirim apa adanya saat flush; refund split dicatat sebagai refund tunai.

## File Terkait

- `resources/js/Utils/offlineDb.ts`
- `app/Http/Controllers/Api/V1/Pos/SyncController.php`
- `docs/testing-manual.md`
