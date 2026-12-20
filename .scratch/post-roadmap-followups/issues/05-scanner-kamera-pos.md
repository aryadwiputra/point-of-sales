# Scanner barcode kamera untuk mobile POS

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 4.

## Latar belakang

Mobile POS sekarang hanya mendukung keyboard-wedge scanner (scanner fisik menembak keyboard event). `html5-qrcode` sudah ada di dependencies tetapi belum terpakai. Operator tanpa scanner fisik perlu input produk via kamera (hp/tablet).

## Pekerjaan

1. Komponen kamera: buka kamera belakang, render video preview, deteksi barcode via `html5-qrcode`.
2. Integrasi ke input scan POS (mobile): hasil scan = perilaku identik keyboard-wedge (cari produk → tambah ke cart / buka varian).
3. Fallback: keyboard-wedge tetap berfungsi; kamera bisa ditutup tanpa effect samping.
4. Izin kamera: minta saat user membuka pemindai (bukan saat load halaman), tangani `denied`/`not-found` dengan pesan ramah.
5. Konteks: HTTPS atau localhost; kamera mati saat pindah tab/halaman.
6. Mobile UX: tombol pemicu besar, preview cukup, tanpa scroll trap.

## Test

- Komponen kamera: render, start/stop, hasil scan memanggil handler yang sama dengan keyboard.
- Test fallback: keyboard-wedge tidak berubah.
- Browser: verifikasi manual di Chromium (kamera virtual/mock bila tersedia) + desktop fallback.

## Kriteria selesai

- Pemindaian kamera menambahkan produk ke cart pada POS mobile.
- Keyboard-wedge tetap berfungsi (regresi).
- `php artisan test` (suite penuh), `npm run lint`, `npm run typecheck`, `npm run build` hijau.
- QA browser mobile (390×844): tombol pemicu, preview, izin ditolak → pesan fallback.

## Comments

Resolution: selesai — commit a69dd8f (scanner barcode kamera html5-qrcode) + verifikasi browser.
