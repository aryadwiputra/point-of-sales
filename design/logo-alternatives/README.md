# Dikasir — Alternatif Logo

Eksplorasi tiga arah identitas untuk **Dikasir**. Baseline `design/logo/` ("Struk d") tidak diubah; folder ini terpisah supaya bisa dibandingkan berdampingan.

## Brief

| Item | Isi |
|---|---|
| Nama | Dikasir (satu kata, D kapital) |
| Produk | POS + operasional retail: transaksi, stok, multi-outlet |
| Audiens | Pemilik toko/warung sampai tim operasional multi-cabang |
| Karakter | Cepat, tepercaya, ramah, membumi |
| Palet | Indigo `#4F46E5`, cyan `#06B6D4`, ink `#111827` (dari `tailwind.config.js`) |
| Wordmark | Inter Bold outlined, dipakai ulang dari baseline (tracking −1,9%) |

Klise yang dihindari: keranjang, struk, barcode, tag harga, mesin kasir, koin, dan huruf d berbadan struk.

## Tiga konsep

**A — Peti** · pictorial dalam wadah
Peti kas: kotak membulat dengan garis tutup dan gagang tersembunyi; gagang menyala cyan. Uang tersimpan rapi, bentuk ramah, native untuk app icon.

**B — Pintu** · letterform
Huruf D kapital dengan pintu terbuka di kakinya dan ambang cyan. Toko buka, siap melayani; bentuk kotak dan tegas.

**C — Timbang** · geometri abstrak
Dua bidang sama berat bertumpu pada satu pivot. Harga adil, dua pihak setara, bentuk alat pasar tanpa mangkuk dan rantai.

## File

```
concepts/
  a-symbol.svg              symbol hitam (256 × 256)
  a-symbol-color.svg        indigo + cyan
  a-lockup-horizontal.svg   symbol + "Dikasir"
  a-lockup-stacked.svg      symbol di atas wordmark
  (idem untuk b- dan c-)
renders/
  concepts.png              concept sheet: mark besar, 64/32/16 px, lockup
  *.png                     render per file
preview.html                size ladder, favicon, latar terang/gelap, konteks
```

## Cara review

1. Buka `renders/concepts.png` untuk perbandingan cepat.
2. Buka `preview.html` untuk uji ukuran 16 px, favicon, latar gelap, dan konteks pemakaian.
3. Pilih satu arah, lalu kit final dibuat di `kit/` (varian warna, small-size cut, favicon/app icon, board, guidelines).

## Catatan

- SVG masih hitam-putih untuk penilaian bentuk; versi warna hanya petunjuk arah.
- Belum ada pengecekan merek. Sebelum dipakai komersial, lakukan pencarian di DJKI/EUIPO/USPTO dan reverse image search.
- Wordmark memakai Inter Bold (SIL OFL 1.1) yang sudah di-outline, sama seperti baseline.
