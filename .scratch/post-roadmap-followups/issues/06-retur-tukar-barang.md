# Alur tukar barang pada retur penjualan

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 5.

## Latar belakang

Retur penjualan saat ini mengembalikan stok item yang diretur dan menghitung nilai refund, tetapi belum ada flow **tukar barang** (exchange): pelanggan menukar item cacat/beda varian dengan item lain, dan sistem harus mencatat stok masuk item lama + stok keluar item baru dalam satu transaksi.

## Desain yang harus diputuskan dulu (grilling)

1. Satu retur dokumen tunggal yang punya item tukar, atau dua transaksi terpisah (retur + penjualan baru) yang di-link?
2. Perlakuan selisih harga: tambah/tahun tunai, refund, atau store credit?
3. Apakah shipping cost masuk nominal retur/tukar?
4. Kapan ditolak: item pengganti beda kategori, stok item pengganti 0, atau item sudah di-retur berulang?

## Pekerjaan

1. Desain keputusan di atas (simpan hasilnya di file ini sebelum implementasi).
2. **Backend service:** retur + exchange dalam satu `DB::transaction` dengan `lockForUpdate` — stok masuk item lama, stok keluar item pengganti, aggregate `products.stock` sinkron.
3. **UI retur:** pilih item retur → opsi "tukar barang" → pilih item pengganti → ringkasan selisih → konfirmasi.
4. **Dokumen:** retur/exchange tercatat di riwayat retur + invoice terkait.

## Test

- Stok: item lama masuk, item baru keluar, agregat benar.
- Selisih harga: skenario tunai/refund/store credit sesuai keputusan desain.
- Tanpa shipping cost pada nominal.
- Stok item pengganti 0 → ditolak dengan pesan.
- Retur lama (tanpa tukar) regresi utuh.

## Kriteria selesai

- Test service + browser flow retur-tukar lolos.
- `php artisan test` (suite penuh), `vendor/bin/pint --test` hijau.
- QA browser: stok terlihat benar setelah retur-tukar (laporan stok per gudang).
- `docs/features/sales-returns.md` + `CHANGELOG.md`.

## Comments

### Keputusan desain (2026-12-17)

1. **Satu dokumen retur + baris exchange** — kolom `exchange_product_id`, `exchange_qty`, `exchange_unit_price` nullable di `sales_return_items`. Tidak ada transaksi kedua; stok masuk/keluar atomik dalam satu `DB::transaction`.
2. **Selisih harga** — `(exchange_unit_price − unit_price lama) × qty_exchange` ditambahkan ke `total_return_amount`; settlement existing (`refund_cash` vs `store_credit`) memperlakukannya sebagai refund/credit. Difference negatif (item pengganti lebih murah) menurunkan refund.
3. **Shipping cost** — di luar nominal (perilaku existing: `total_return_amount` hanya dari item).
4. **Penolakan** — stok item pengganti 0 (track stock) → `ValidationException`; `exchange_qty` wajib ≤ `qty_return`; item pengganti harus produk aktif.
5. **Profit** — entri Profit negative dari item lama tetap; item pengganti keluar tidak menambah entri Profit baru (difference sudah mencerminkan nilai). Dicatat di docs sebagai batasan.

Resolution: selesai — commit 9b1cfee (alur tukar barang/exchange pada retur) + 3 test.
