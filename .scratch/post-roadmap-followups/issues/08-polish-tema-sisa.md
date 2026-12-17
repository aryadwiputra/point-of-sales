# Sisa polish UI — migrasi tema Modern yang tersisa + kontrol densitas

Status: resolved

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

## Resolution (2026-12-19)

### Keputusan #3 — bentuk kontrol densitas: preferensi akun (selesai, commit `fdb6821`)

Mengikuti pola appearance persis, bukan per-layout:

- Kolom additive `users.appearance_density` (`comfortable` default, `compact` opt-in) + migration.
- `config/appearance.php` → `densities`; validasi `Rule::in`; `Appearance::for()`/`toColumns()`; hidden dari serialisasi; shared props `appearance.density`.
- Stamp `data-appearance-density` di Blade bootstrap + `ThemeSwitcherContext`; `data-density` di shell modern (DashboardLayout + POSLayout).
- Form tampilan (dialog modern) = fieldset **Kepadatan** (Normal/Padat) dengan pratinjau ikut ter-stamp.
- `modern.css` scoped `.modern-theme[data-density='compact']`: padding `main`, header/body kartu (marker `m-card-header`/`m-card-body`), sel tabel. Tema klasik tidak terpengaruh.
- Test: `AppearancePreferenceTest` (persist compact + default comfortable + validasi `tight` ditolak); suite penuh hijau; browser QA (pilih Padat → simpan → reload → `data-density="compact"`).

### Keputusan #4 — halaman publik/setup/portal: tetap klasik (eksplisit)

Tidak ikut dimigrasi. Sudah tercatat di `docs/features/appearance-theme.md` (Cakupan dan batasan) dan tiket ini sejak awal.

### Keputusan #2 — migrasi per domain: Paket 1–8 selesai

Semua domain 1–8 + POS sudah punya halaman Modern khusus (registry `config/appearance.php` = 66 entri; inventaris `.scratch/modern-theme/issues/01-inventaris-migrasi.md`). Sisa **klasik-only fallback = 30 halaman** (Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2) — backlog untuk paket migrasi berikutnya (Paket 9), bukan scope tiket ini. Keputusan eksplisit: tidak ada migrasi otomatis.

### Sisa backlog (luar scope tiket ini)

- Migrasi 30 halaman klasik-only (Paket 9): Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2.
