# 09 — Paket 9: Sisa halaman klasik-only (Settings, Members, SalesReturns, Profile, CashierShifts, AuditLogs)

**Status:** done
**Tanggal:** 2026-12-20
**Bergantung pada:** 01-inventaris-migrasi, 08 (backlog paket 9 di resolution tiket 08)

## Ringkasan

Paket 9 = backlog yang disepakati pada resolution tiket 08: migrasi 30 halaman klasik-only
ke tema Modern mengikuti pola Paket 1–8.

| Domain | Halaman | Commit |
|---|---|---|
| AuditLogs | Index, Show | `d95ca97` (batch 1+2 digabung) |
| CashierShifts | Index, Show | `d95ca97` (batch 1+2 digabung) |
| Profile | Edit (+ 3 partial form modern) | `d95ca97` (batch 1+2 digabung) |
| Members | Index, Create, Edit, Form (bersama), Show | `d95ca97` (batch 1+2 digabung) |
| SalesReturns | Index, Form (bersama), Show, Create | `169868c` (batch 3) |
| Settings | Store, Target, Loyalty, Printer, Whatsapp, Payment, BankAccounts, BankAccountForm, Units, PriceLists, PriceListItems, Webhooks, Outlets/Index (13) | `3012f6f` (batch 4) |

## Keputusan desain

- **Form bersama** (Members/Form, SalesReturns/Form): satu komponen dengan layout + registry
  dipisah Create/Show wrapper — pola Domain 5 (CustomerVouchers) & 6.
- **Settings**: 13 halaman dipindah ke `Themes/Modern/Pages/Dashboard/Settings/`; page header,
  kartu, switch, dan dialog memakai primitif modern. Repeater & Radio modern baru (Loyalty
  tier threshold, Printer mode radio).
- **Primitif baru**: `Switch`, `StatCard`, `Radio`, `Repeater` (modern), helper `modernTone`.
- **i18n**: key baru (paritas id/en): `cashierShifts.closingDifference`, `members.memberCodeLabel`,
  `settings.whatsapp.connectedLabel`, `priceLists.productCountShort/normalPrice`,
  `settings.payment.inactiveSuffix/bankTransferTitle/webhookUrlsTitle`.
- **Resolusi halaman**: 13 controller domain di-wire ke `Appearance::page()`; registry
  `config/appearance.php` kini **91 entri**.

## Verifikasi

- `php artisan test` — suite penuh exit 0 (14 passed, 6049 assertions).
- `php artisan test --filter=AppearancePreferenceTest` — resolver test diperluas: modern +
  fallback classic untuk semua halaman baru (968 assertions total).
- `npm run lint` / `npm run typecheck` / `npm run build` — bersih.
- Browser QA (server dev, akun modern):
  - 15 halaman + 3 create page dirender `.modern-theme`, tanpa `.modern-legacy` dan tanpa
    console error.
  - Drawer mobile (390px) terbuka; dark mode (`data-appearance-mode=dark`); switch bahasa
    ID↔EN via menu akun bekerja (h1 berganti).
  - Regresi klasik: `Dashboard/SalesReturns/Index` tetap resolve untuk akun classic (test).