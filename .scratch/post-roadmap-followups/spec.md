# Spec: Penanganan gap pasca-roadmap

Status: resolved
Dibuat: 2026-12-17
Sumber: analisis gap setelah seluruh item `laneNext` dan `laneLater` rilis (v3.1.x), termasuk dokumentasi fitur di `docs/features/`.

## Konteks

Roadmap publik (`/` dan `/roadmap`) sudah tidak punya item `laneNext` maupun `laneLater` yang tersisa — pembayaran online dine-in, approval pembayaran piutang, cetak thermal via jaringan, HPP per modifier, portal pelanggan lanjutan, dan webhook event API sudah rilis.

Yang tersisa adalah:

1. `laneNow` di roadmap tampak stale — tiga item masih ditulis "In progress" padahal secara implementasi sudah tercakup.
2. Batasan fitur yang terdokumentasi resmi tetapi belum ditangani (webhook retry manual, CSP masih Report-Only, bypass single-outlet legacy default `true`, cakupan audit log parsial, scanner kamera belum ada, retur penjualan tanpa tukar barang, split payment offline, migrasi tema Modern belum selesai).

## Tujuan

Menutup gap tersebut secara bertahap dengan prioritas risiko-rendah lebih dulu, setiap fase dapat dirilis dan di-revert secara independen, tanpa mengubah kontrak fitur yang sudah stabil.

## Non-goal

- Mengganti laporan akuntansi/forecasting penuh.
- Mengubah model multi-outlet atau multi-warehouse.
- Refactor besar di luar cakupan tiap fase.

## Urutan fase

Setiap fase wajib:

- Menambah/memperbarui test yang menguji perilaku baru dan regresi terdekat.
- Update dokumentasi fitur terkait dan `CHANGELOG.md` bila user-visible.
- Verifikasi browser untuk perubahan UI (desktop + mobile, ID/EN, light/dark).
- Lolos `php artisan test` (suite penuh), `vendor/bin/pint --test`, `npm run lint`, `npm run typecheck`, `npm run build`.

### Fase 0 — Housekeeping roadmap (risiko: nol)

- Verifikasi item `laneNow` benar-benar sudah tercakup kode/test:
  - Multi-outlet stabilisation
  - F&B menu modifiers
  - API hardening
- Pindahkan ke seksi rilis pada `resources/js/Pages/Welcome.tsx` + `resources/js/i18n/locales/id.json` dan `en.json`.
- Update `CHANGELOG.md` bila perlu.

**Kriteria selesai:** halaman `/` (ID + EN) menampilkan `laneNow` sesuai kondisi sebenarnya; tidak ada key i18n hilang.

### Fase 1 — Webhook manual retry per delivery (risiko: rendah)

- **Backend:** endpoint retry delivery (guard permission webhook; hanya status gagal/pending), reset `attempts`, dispatch ulang job/HTTP call, catat audit log.
- **Frontend:** tombol "Kirim Ulang" pada tabel pengiriman terakhir; disabled untuk status terkirim.
- **Test:**
  - retry sukses → status `delivered`
  - retry gagal → status `failed` dan `attempts` naik
  - permission ditolak untuk role tanpa akses
  - delivery yang sudah sukses tidak bisa di-retry
- **Dokumentasi:** `docs/features/webhooks.md` + `CHANGELOG.md`.

**Kriteria selesai:** verifikasi browser dengan listener lokal (seperti verifikasi webhook sebelumnya) menunjukkan pengiriman ulang berhasil; suite penuh hijau.

### Fase 2 — Hardening keamanan (risiko: sedang)

- Audit seluruh respons/halaman untuk pelanggaran CSP, lalu ubah CSP dari Report-Only ke enforce (hapus `unsafe-inline`/`unsafe-eval` yang masih dipakai atau nonce-kan).
- Ubah `SECURITY_LEGACY_SINGLE_OUTLET_BYPASS` default menjadi `false`, sertakan catatan migrasi untuk instalasi lama.
- **Test:** header CSP ada di semua route; tidak ada error console CSP di halaman utama; test otorisasi single-outlet untuk default baru.

**Kriteria selesai:** browser dashboard, POS, setup, dan halaman publik bebas console CSP error; suite penuh hijau.

### Fase 3 — Cakupan audit log (risiko: rendah–sedang)

- Enumerasi seluruh mutasi CRUD (produk, kategori, customer, supplier, outlet/warehouse, user/role, payment settings) dan pastikan masing-masing memanggil audit log.
- **Test:** create/update/delete tiap entitas menghasilkan entri audit yang benar.

**Kriteria selesai:** halaman Audit Log menampilkan entri baru untuk semua mutasi yang dienumerasi; suite penuh hijau.

### Fase 4 — Scanner barcode kamera untuk mobile POS (risiko: rendah–sedang)

- Manfaatkan `html5-qrcode` yang sudah ada di dependencies; komponen kamera dengan fallback keyboard-wedge.
- Integrasikan ke input scan POS; tangani izin kamera dan konteks HTTPS/localhost.
- **Test:** komponen kamera + fallback manual.
- **Verifikasi:** browser dengan kamera virtual/mock; lint/typecheck/build.

**Kriteria selesai:** pemindaian via kamera menambahkan produk ke cart pada POS mobile; fallback manual tetap berfungsi.

### Fase 5 — Alur tukar barang pada retur penjualan (risiko: sedang)

- Desain: retur + exchange dalam satu transaksi; stok masuk kembali dan stok keluar item pengganti dalam satu `DB::transaction` dengan `lockForUpdate`.
- **Backend service + UI retur.**
- **Test:** mutasi stok, selisih harga, tanpa shipping cost.

**Kriteria selesai:** test service dan browser flow retur-tukar lolos; stok produk asal dan pengganti sesuai; suite penuh hijau.

### Fase 6 — Split payment offline (risiko: tinggi)

- Sinkronkan cart/checkout offline dengan kemampuan split payment; antrean tetap idempoten via `client_uuid`.
- **Test:** checkout offline split payment → flush ke server → stok dan pembayaran benar; tidak ada double-apply.

**Kriteria selesai:** simulasi offline (DevTools) menghasilkan sinkronisasi tepat sekali tanpa selisih stok/pembayaran; suite penuh hijau.

### Fase 7 — Sisa polish UI (risiko: rendah)

- Lanjutkan migrasi tema Modern yang tersisa.
- Kontrol densitas user (jika diputuskan diperlukan).

**Kriteria selesai:** browser ID/EN di light/dark untuk domain yang dimigrasikan; tidak ada regresi tema klasik.

## Ringkasan urutan

1. Fase 0 — Housekeeping roadmap
2. Fase 1 — Webhook manual retry
3. Fase 2 — CSP enforce + legacy bypass default
4. Fase 3 — Audit log coverage
5. Fase 4 — Scanner kamera
6. Fase 5 — Tukar barang
7. Fase 6 — Split payment offline
8. Fase 7 — Sisa polish tema

Mulai dari Fase 0 dan Fase 1 (risiko rendah, cepat, terisolasi).

## Resolution (2026-12-20)

Seluruh fase 0–7 selesai (tiket 01–08 resolved) + Paket 9 migrasi tema. Roadmap publik disinkronkan: v3.1.2 masuk timeline, `laneNow` menjadi "Rilis kandidat" (menunggu tag berikutnya).
