# Offline Mode

Offline mode membantu kasir menjalankan alur kasir penuh ketika koneksi terputus — bukan hanya menyelesaikan checkout yang sudah disiapkan.

## Perilaku

- **Cart lokal penuh** (`_offline_cart` di `Utils/offlineDb.ts`): menambah produk,
  mengubah qty, dan checkout berjalan penuh saat offline. Cart meniru bentuk cart
  server sehingga POS merendernya tanpa perubahan; cart dikosongkan setelah masuk
  antrean.
- **Master data di-cache** (v4, TTL 24 jam): `products`, `customers`, `_categories`,
  `_members`, `_suppliers`, `_regions`, `_meta`. Cache disemai saat online di halaman
  POS; region (±84rb baris) di-fetch sekali via `regions.all`, bukan payload per load.
- **Region cascade offline**: form tambah pelanggan di POS memakai provinsi →
  kab/kota → kecamatan → desa dari cache; fallback endpoint server saat cache kosong.
- **Pricing offline**: tanpa promo/voucher engine — total dihitung dari harga unit
  cart (`buildOfflinePricingPreview`).
- Transaksi checkout dimasukkan ke IndexedDB `pending_transactions` ketika offline.
- Queue dikirim ke `POST /api/v1/pos/transactions/sync` saat koneksi kembali.
- `client_uuid` menjaga sinkronisasi tetap idempotent.
- Server tetap menjadi sumber harga dan validasi akhir.

## Batasan

- Promo/voucher/poin tidak dihitung saat offline (diterapkan server saat flush).
- Tahan transaksi (hold/resume) hanya tersedia saat online — cart lokal tidak
  memiliki hold.
- Konflik stok atau perubahan harga diselesaikan oleh validasi server ketika queue flush.
- **Resolusi konflik dapat di-action dari antrean** (Fase F v3.4): record ber-status
  `conflict` menampilkan tiga tombol — **Pakai Server** (salinan server menang, antrean
  dilepas), **Ubah qty** (payload diganti lalu `POST
  /api/v1/pos/transactions/{uuid}/resolve` meng-update transaksi server: qty, harga,
  stok + mutasi, profit, pajak, total, dan fingerprint), dan **Buang**. Fingerprint
  hasil override sama dengan flush berikutnya, sehingga tidak conflict ulang.
- Split payment tersedia saat offline: tenders masuk antrean dalam satu entri offline
  dan dikirim apa adanya saat flush; refund split dicatat sebagai refund tunai.

## File Terkait

- `resources/js/Utils/offlineDb.ts`
- `resources/js/Pages/Dashboard/Transactions/hooks/useOfflineCartFlow.ts`
- `resources/js/Pages/Dashboard/Transactions/hooks/usePosCart.ts`
- `app/Http/Controllers/Api/V1/Pos/SyncController.php`
- `app/Http/Controllers/Apps/Admin/RegionController.php`
- `docs/testing-manual.md`
