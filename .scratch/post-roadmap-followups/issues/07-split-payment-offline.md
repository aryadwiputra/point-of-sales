# Split payment offline

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 6.

## Latar belakang

Checkout offline sudah mendukung satu metode bayar per transaksi (idempoten via `client_uuid`, harga server menang saat flush). Split payment (bayar gabungan 2+ metode) saat ini hanya tersedia saat online — dokumen `docs/features/pos-transactions.md` mencatat batasan ini.

## Pekerjaan

1. **Analisis:** telusuri alur checkout offline sekarang (queue, flush, `client_uuid`, konflik harga/stok) dan titik split payment di checkout online.
2. **Model data offline:** representasikan N metode bayar dalam satu entri offline (bukan N entri).
3. **Flush:** saat reconnect, kirim split payment dengan urutan idempoten; server memvalidasi total, stok, dan tidak double-apply saat retry.
4. **Konflik:** harga server menang; jika stok/total berubah, tetap terapkan dengan aturan yang sudah ada untuk checkout online.
5. **UI offline:** form split payment saat offline — daftar metode, alokasi nominal, sisa otomatis 0; validasi sebelum simpan ke antrean.

## Test

- Checkout offline split payment (2 metode) → flush → stok benar, pembayaran total = grand total, tidak ada double-apply pada retry.
- Offline + harga berubah → aturan konflik sama dengan checkout online.
- Offline single-payment regresi utuh.
- Idempotensi: dua flush untuk `client_uuid` sama = satu transaksi.

## Kriteria selesai

- Simulasi offline (DevTools) menghasilkan sinkronisasi tepat sekali tanpa selisih stok/pembayaran.
- `php artisan test` (suite penuh), `vendor/bin/pint --test`, `npm run lint`, `npm run typecheck`, `npm run build` hijau.
- QA browser mobile: input split payment saat offline + flush.
- `docs/features/offline-mode.md` + `docs/features/pos-transactions.md` + `CHANGELOG.md`.

## Comments

### Keputusan desain (2026-12-17)

1. **Satu entri offline dengan `tenders[]`** — payload queue menyimpan array tenders (max 2, sesuai `TransactionTenderService::normalize`); `payment_method` hasil flush tetap `split` bila tenders > 1 (perilaku `CheckoutService` existing).
2. **Fingerprint menyertakan tenders** — `CheckoutFingerprint::fromSyncPayload` menormalisasi `tenders` (method, amount, cash_received, bank_account_id) sehingga reuse `client_uuid` dengan tenders berbeda = `conflict`, retry identik = `duplicate`.
3. **Konflik harga** — tetap aturan existing: server preview pricing menang; total tenders ≠ grand total ditolak `normalize` (validasi `cash` kurang untuk tender cash).
4. **Idempotensi** — `client_uuid` per baris queue; double flush ditolak lookup `client_uuid` existing (existing behavior).
5. **UI offline** — split diizinkan offline: `splitOffline` guard dihapus, validasi sisa = 0 sama dengan online; form split yang sudah ada dipakai apa adanya.

Resolution: selesai — commit 99b3211 (split payment offline) + 3 test sync.
