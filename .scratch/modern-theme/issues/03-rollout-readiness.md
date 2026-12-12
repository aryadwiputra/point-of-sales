# 03 — Rollout Readiness (Paket 8)

**Status:** ready-for-human
**Tanggal:** 2026-12-12
**Bergantung pada:** 01-inventaris-migrasi, 02-verifikasi-risiko

## Ringkasan

Paket 8 = kesiapan rollout. Semua paket 1–7 selesai. Ini catatan rollout final:
cakupan terpasang, verifikasi, rollout operasional, dan backlog tersisa.

## Cakupan terpasang

| Metrik | Nilai |
|---|---|
| Halaman Inertia total | 123 klasik + 69 modern |
| Entri registry `modern_pages` | 65 |
| Halaman modern tanpa registry | 4 (3 `Form` bersama + 1 test) |
| Halaman klasik-only (fallback) | 30 (Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2) |
| Default tema | `classic` (additive, migrasi aman) |
| Bundle client | `app.js` 716 kB (pre-existing; lazy-load per halaman modern) |
| Bundle SSR | `ssr.js` 316 kB |
| Service worker | cache-first per hash build; deploy baru otomatis invalidate |
| `APP_VERSION` | v3.1.2 |

## Verifikasi (rerun setelah edit terakhir)

| Check | Hasil |
|---|---|
| `php artisan test` | exit 0 — 14 passed, 5360 assertions |
| `npm run typecheck` / `lint` | bersih |
| `npm test` | 104 passed (25 files), termasuk architecture.test 22 |
| `npm run build` | client + SSR sukses |
| Browser QA | desktop + mobile, light/dark, kedua tema, tanpa error |

## Rollout operasional

1. **Opt-in, bukan default.** `appearance_theme` default `classic`; user memilih modern lewat form tampilan. Tidak ada perubahan default otomatis.
2. **Rollback aplikasi** = mekanisme deployment proyek. Preferensi additive (4 kolom, default aman) — tidak perlu rollback DB.
3. **Escape hatch server-side**: set `appearance_theme = 'classic'` untuk akun bermasalah.
4. **Service worker**: nama cache diturunkan dari hash build; deploy baru otomatis membuang cache lama. Verifikasi setelah deploy agar browser tidak mencampur asset lama + resolver baru.
5. **Dua akun, satu perangkat/proses SSR**: resolver deterministik per request; tidak ada kebocoran tema (teruji di `AppearancePreferenceTest`).

## Backlog tersisa (di luar paket 1–7)

| Kelompok | Halaman | Catatan |
|---|---|---|
| Settings | 13 halaman (Store, Target, Payment, Printer, Whatsapp, BankAccounts, BankAccountForm, PriceLists, PriceListItems, Loyalty, Outlets, Units, Warehouses) | Belum masuk registry; shell modern + legacy.css. Migrasi bertahap bila diminta. |
| Members | 5 (Index, Create, Edit, Show, Form) | CRM member; belum masuk registry. |
| SalesReturns | 4 (Index, Create, Show, Form) | Belum masuk registry. |
| CashierShifts | 2 (Index, Show) | Belum masuk registry. |
| AuditLogs | 2 (Index, Show) | Belum masuk registry. |
| Profile | 4 (Edit + Partials) | Belum masuk registry. |
| Publik/Auth/Setup | Login, Register, Forgot/Reset/ConfirmPassword, Setup/Wizard, Welcome, Public/*, Error | Klasik sampai keputusan eksplisit (baris 8 inventaris plan). |

## Keputusan pengguna (2026-12-12)

1. **Default tema** — **tetap `classic`.** Buka `modern` sebagai default setelah domain prioritas (POS & transaksi operasional harian) disetujui penuh. Tidak ada perubahan default otomatis.
2. **Area publik/auth/setup** — **tetap klasik.** Tidak dibuka ke tema modern sampai keputusan eksplisit berikutnya.
3. **Backlog Settings/Members/SalesReturns/CashierShifts/AuditLogs/Profile** — **ditunda.** Cukup shell modern + `legacy.css` untuk sekarang; migrasi penuh menyusul bila diminta.

## Petunjuk pemulihan

- Preferensi additive di `users` (4 kolom, default aman) — rollback aplikasi tanpa rollback DB.
- Tombol **Kembali ke klasik** + pilihan tema Klasik; halaman klasik tidak pernah diubah.
- Shell modern bermasalah → set `appearance_theme = 'classic'` untuk akun bermasalah.

## Comments

