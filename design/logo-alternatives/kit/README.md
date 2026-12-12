# Kit Logo Dikasir: Peti

Paket final untuk arah **Peti** (konsep A), hasil dari tiga konsep di `../concepts/`. Status: **usulan final, belum dipasang di aplikasi**. Logo lama di `../../logo/` ("Struk d") tidak disentuh dan tetap jadi baseline sampai arah ini disetujui.

## Isi

```
kit/
├── src/                     master SVG (sumber kebenaran)
│   ├── dikasir-symbol.svg             simbol satu warna, 256, standar
│   ├── dikasir-symbol-color.svg       simbol indigo + cyan
│   ├── dikasir-symbol-small.svg       small cut untuk ≤ 24 px
│   ├── dikasir-symbol-small-color.svg small cut berwarna
│   ├── dikasir-lockup-horizontal.svg  lockup hitam 560 × 256
│   ├── dikasir-lockup-horizontal-color.svg
│   ├── dikasir-lockup-stacked.svg     lockup bertumpuk 240 × 256
│   ├── dikasir-lockup-stacked-color.svg
│   ├── dikasir-icon.svg               ikon aplikasi 512 × 512
│   ├── dikasir-icon-black.svg         ikon hitam untuk cetak
│   └── dikasir-wordmark.svg           wordmark lama, tidak diubah
├── variants/                ekspor siap pakai
│   ├── dikasir-symbol-{black,white,mono-4f46e5,square,favicon}.svg + PNG 32/512/1024
│   ├── dikasir-lockup-horizontal-{black,white,mono-4f46e5}.svg + PNG 1200
│   └── favicon.ico, favicon.svg, favicon-16/32/48.png,
│       apple-touch-icon.png, icon-192/512.png, maskable-512.png,
│       site.webmanifest, head-snippet.html
├── board/                   presentasi (HTML + 5 slide PNG 1280 × 800)
│   ├── presentation.html
│   ├── slides/slide-01..05.png
│   └── spec.json            isi presentasi, bisa diedit lalu dibangun ulang
├── brand-guidelines.md      panduan satu halaman
└── tools/build.py           generator semua SVG di src/
```

## Cara pakai

**Web / PWA.** Salin `variants/` ke `public/` aplikasi, lalu tempel isi `variants/head-snippet.html` di `<head>` layout utama. Tema manifest sudah `#4F46E5`.

**Di aplikasi.** Untuk logo di header, pakai `src/dikasir-lockup-horizontal-color.svg` sebagai `<img>` atau inline SVG. Simbol saja untuk sidebar sempit.

**Cetak.** Pakai file `-black.svg` atau `-white.svg` di `variants/`; jangan pakai PNG bila printer butuh vektor.

**Ubah geometri.** Edit `tools/build.py` lalu jalankan `python3 tools/build.py` dari folder `kit/`. Semua SVG di `src/` ditulis ulang dari satu sumber.

## Catatan

- Warna diambil dari `tailwind.config.js`: indigo 600 `#4F46E5`, cyan 500 `#06B6D4`, ink `#111827`. Warna status (emerald, amber, rose) tidak dipakai di logo.
- Belum ada pengecekan merek dagang. Sebelum dipakai komersial, cek kelas 9 dan 42 di PDKI.
- Angka pada panduan (ruang kosong, ukuran minimum, kontras) sudah diukur dari file, bukan perkiraan.
- Diasumsikan wordmark tetap "Dikasir" dan memakai path lama; bila nama berubah, `dikasir-wordmark.svg` harus dibuat ulang.
