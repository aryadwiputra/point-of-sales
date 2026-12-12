# Panduan Logo Dikasir: Peti

Satu halaman untuk desainer dan developer. Semua angka di bawah memakai kanvas **256 × 256** pada file master `src/dikasir-symbol.svg`.

## 1. Cerita

Satu peti uang: penutup di atas, pegangan di tengah. Benda yang menyimpan nilai, digambar sesederhana mungkin supaya tetap terbaca di 16 px. Tiga kata yang dijaga: **rapi, cepat, tepercaya**.

## 2. Konstruksi

| Elemen | Ukuran | Posisi (x, y) | Radius |
| --- | --- | --- | --- |
| Badan peti | 208 × 208 | 24, 24 | 56 |
| Celah penutup | 160 × 16 | 48, 76 | 8 |
| Celah pegangan | 64 × 16 | 96, 152 | 8 |

- Celah selalu **berlubang** (knockout): warnanya adalah warna latar, tidak pernah abu-abu atau putih pucat.
- Small-size cut (`src/dikasir-symbol-small.svg`): celah dipertebal jadi 24 unit (penutup 156 × 24 di 50, 72; pegangan 76 × 24 di 90, 148). Pakai ini untuk semua pemakaian di bawah 24 px.
- Ikon (`src/dikasir-icon.svg`, 512 × 512): badan peti mengisi penuh kanvas dengan radius 115, simbol 384 px (75%), celah 44 px. Cukup ruang aman untuk maskable icon.

## 3. Varian

| File | Dipakai untuk |
| --- | --- |
| `src/dikasir-symbol-color.svg` | Simbol penuh warna, aplikasi dan web (≥ 24 px) |
| `src/dikasir-symbol.svg` | Simbol satu warna hitam, cetak dan dokumen |
| `src/dikasir-symbol-small.svg` | Simbol di bawah 24 px, termasuk favicon |
| `src/dikasir-lockup-horizontal-color.svg` | Lockup utama: header, halaman masuk, materi promo |
| `src/dikasir-lockup-horizontal.svg` | Lockup satu warna untuk cetak |
| `src/dikasir-lockup-stacked-color.svg` | Ruang sempit atau mendekati persegi: kemasan, signage, sampul |
| `src/dikasir-wordmark.svg` | Nama saja, tanpa simbol |
| `src/dikasir-icon.svg` | Ikon aplikasi dan PWA, 512 × 512 |

Lockup horizontal: simbol tinggi 176, tinggi huruf 84, jarak 48, kanvas 560 × 256. Lockup bertumpuk: simbol 160, tinggi huruf 60, jarak 26, kanvas 240 × 256.

## 4. Warna

| Peran | Hex | Catatan |
| --- | --- | --- |
| Indigo 600 (utama) | `#4F46E5` | Badan peti, wordmark mono, tombol utama |
| Cyan 500 (aksen) | `#06B6D4` | **Hanya** celah pegangan. Tidak untuk teks |
| Ink | `#111827` | Wordmark pada lockup berwarna |
| Putih | `#FFFFFF` | Celah pada ikon dan versi reversed |

Kontras terukur: indigo di atas putih **6.29:1** (aman untuk teks), ink di atas putih **17.74:1**, putih di atas indigo **6.29:1**. Cyan di atas putih hanya **2.43:1** dan cyan di atas indigo **2.59:1**, jadi cyan murni dekoratif.

Versi reversed: pakai `variants/dikasir-symbol-white.svg` atau `variants/dikasir-lockup-horizontal-white.svg` di atas latar indigo 600 atau ink.

## 5. Ruang kosong dan ukuran minimum

- Ruang kosong minimum di sekeliling logo: **24 unit** (12% tinggi simbol). Untuk lockup, ukur dari tepi huruf dan tepi simbol.
- Ukuran minimum digital: simbol 16 px (small cut), lockup horizontal 120 px, lockup bertumpuk 72 px.
- Ukuran minimum cetak: simbol 8 mm, lockup horizontal 32 mm, lockup bertumpuk 20 mm.

## 6. Tipografi

Wordmark "Dikasir" memakai **Inter Bold** dengan tracking rapat dan sudah di-outline di `src/dikasir-wordmark.svg`. Jangan mengetik ulang, jangan ganti font, jangan ubah jarak huruf.

Teks pendamping di produk: **Plus Jakarta Sans** (sama dengan aplikasi). Angka transaksi di UI: **JetBrains Mono** bila butuh kolom angka rata.

## 7. Jangan

1. Jangan regangkan, miringkan, atau putar logo.
2. Jangan isi celah dengan warna selain latar (tidak ada celah abu-abu).
3. Jangan tambah gradien, bayangan, outline, atau efek timbul.
4. Jangan ubah radius sudut atau lebar celah.
5. Jangan pakai cyan untuk teks atau ikon kecil.
6. Jangan taruh di foto ramai tanpa bidang penuh di belakangnya.
7. Jangan pakai lockup horizontal di bawah 120 px; ganti ke simbol.

## 8. Ikon web

Sudah siap di `variants/`:

| File | Ukuran | Pakai |
| --- | --- | --- |
| `favicon.ico` | 16/32/48 | `<link rel="icon" href="/favicon.ico" sizes="any">` |
| `favicon.svg` | vektor | `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` |
| `favicon-16/32/48.png` | 16, 32, 48 | Cadangan PNG |
| `apple-touch-icon.png` | 180 | iOS home screen, latar penuh |
| `icon-192.png`, `icon-512.png` | 192, 512 | PWA |
| `maskable-512.png` | 512 | PWA maskable, latar penuh |
| `site.webmanifest` | — | Manifest PWA, tema `#4F46E5` |

Snippet lengkap ada di `variants/head-snippet.html`.
