# Sisa polish UI — migrasi tema Modern yang tersisa + kontrol densitas

Status: ready-for-human

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 7.
Terhubung: `.scratch/modern-theme/issues/` (paket migrasi tema berjalan).

## Latar belakang

Migrasi tema Modern belum menyentuh seluruh domain — sebagian halaman masih memakai lapisan kompatibilitas `legacy.css` (shell modern, komponen klasik). Densitas antarmuka (spacing/keterbacaan) belum menjadi kontrol user.

## Pekerjaan

1. **Inventaris sisa:** gunakan hasil `.scratch/modern-theme/issues/01-inventaris-migrasi.md` sebagai basis — daftar domain yang masih 🟡/⬜.
2. **Migrasi per domain** mengikuti pola yang sudah ada di Paket 1–6 (list → detail → create/edit → aksi → error → state kosong), dengan kriteria selesai per domain:
   - Semua alur domain berfungsi di kedua tema dengan route, permission, dan validasi yang sama.
   - QA browser: desktop/tablet/mobile, light/dark/system, ID/EN, keyboard, permission terbatas.
   - Regresi klasik tidak muncul; komponen yang berubah dari `legacy.css` diverifikasi state-nya.
   - Tes perilaku untuk jalur berisiko (stok, pembayaran, offline).
3. **Kontrol densitas user:** putuskan bentuknya (opsi: compact/comfortable di halaman profil, tersimpan di server seperti preferensi tema, atau per-layout). Implementasi setelah keputusan diambil.
4. **Keputusan halaman publik/setup/portal:** tetap klasik atau ikut dimigrasi — keputusan eksplisit, bukan default.

## Test

- Regresi tema: preferensi per akun, classic ↔ modern, `system`.
- Halaman yang dimigrasikan: render kedua tema.
- Browser QA matrix per domain (lihat kriteria di atas).

## Kriteria selesai

- Domain yang dimigrasikan lolos QA matrix lengkap.
- Tidak ada regresi tema klasik.
- `php artisan test` (suite penuh), `vendor/bin/pint --test`, `npm run lint`, `npm run typecheck`, `npm run build` hijau.
- `docs/features/` diperbarui bila ada perubahan user-visible.

## Comments
