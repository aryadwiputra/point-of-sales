# ADR 0004: Frontend UI Structure

## Status

Accepted.

## Context

The frontend mixed visual primitives, dashboard chrome, page orchestration, and domain widgets in the same folders. Form fields were duplicated, modals were fragmented, and several components depended on Inertia, axios, SweetAlert, or page-level state.

## Decision

- `resources/js/Components/UI` contains presentational primitives only: layout, typography, form controls, overlays, data display, and input helpers.
- Current primitives: `Button`/`IconButton`, `Input`, `Textarea`, `Select`, `Combobox`, `Checkbox`, `Radio`, `Switch`, `Field`, `Fieldset`, `Label`, `FieldError`, `SearchInput`, `DateInput`, `DateTimeInput`, `Modal`, `Drawer`, `ConfirmDialog`, `PromptDialog`, `Card`, `StatCard`, `EmptyState`, `PageHeader`, `Table`, `Repeater`. Pagination chrome lives in `Components/App/Pagination`.
- `resources/js/Components/App` contains dashboard chrome.
- Domain folders (`POS`, `DineIn`, `Kitchen`, `Receipt`, `Barcode`, `Brand`) contain domain composition.
- `resources/js/Layouts` contains page shells only.
- `resources/js/Pages` contains route screens and page-local composition.
- UI components never import Inertia, axios, services, or pages.
- Forms use `Field` plus `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `DateInput`, or `DateTimeInput`. `DateInput`/`DateTimeInput` render a custom calendar popover, and single-value `Select` renders a custom Headless UI listbox; multiple-value `Select` intentionally keeps the native control. Date and datetime controls never use native `<input type="date">` outside `DateInput`/`DateTimeInput`.
- Repeated form rows use `Fieldset` and `Repeater`; searchable selects use `Combobox`; binary settings use `Switch`.
- Standard modals use `UI/Modal`; destructive confirmations use `UI/ConfirmDialog`.
- Side panels use `UI/Drawer`; text-input confirmations use `UI/PromptDialog`.
- Tables use `UI/Table`; page headers, cards, empty states, and stat tiles use `PageHeader`, `Card`, `EmptyState`, and `StatCard`. List tables use `Table.Card` for the header/container and `Table.Empty` for the in-table empty row; `EmptyState` is for grid-only views.
- Tables use one visual shell. `Table.Card` owns the border, radius, shadow, and header spacing (`border-b px-5 py-4`); the inner `Table` is flush with no border, radius, or padding. Tables nested inside an existing card stay bare and use `mt-4`/`mt-3` spacing instead of adding another `Table.Card`.
- Page headings are text-only. Icons belong in actions, cards, stats, and empty states, never inside an `<h1>`.
- Currency, date, and number formatting live in `Utils/format.ts`.
- Colors use slate, primary, success, warning, and danger only.
- Radius scale (one source): controls `rounded-lg`, cards/surfaces `rounded-xl`, modals, drawers, and hero/gradient cards `rounded-2xl`, badges/pills/dots `rounded-full`. No `rounded-md`, `rounded-sm`, `rounded-3xl` outside documented marketing CTAs; full-width row overrides (`!rounded-none`) are the only `rounded-none` usage.
- Dark surface contract (3 tiers): page background `slate-950`, card/surface `slate-900`, elevated (dropdown, popover, nested panel, hover row) `slate-800`. Borders `slate-800`. Public light-only pages stay `bg-slate-50`.
- Stat tiles use `UI/StatCard`: flat `tone` variant or `gradient` variant (`gradient` + optional `trend` + `progress`). Local gradient stat cards inside pages are not allowed.
- Date controls use `UI/DateInput` (headlessui `Popover` for the panel: focus trap, escape, outside-click) with roving-tabindex arrow-key navigation (`←→` ±1 day, `↑↓` ±7 days, `Home`/`End`) and `aria-selected`/`aria-current` on day cells. The panel and grid are `role="grid"`/`columnheader`; day cells stay native buttons.
- POS user-facing strings live in the `transactions` and `customers` namespaces (plus `common.*` for shared labels); no hardcoded strings in POS components, hooks, layout, or page. Cart items render through `Components/POS/CartItem` (extracted from the PosCartTable IIFE).
- All user-facing strings across `Pages`, `Components`, and `Layouts` resolve through `react-i18next`; new keys are added to `id.json` and `en.json` together (the architecture test keeps the locales key-for-key aligned). UI primitives may import `react-i18next` only for presentational fallbacks (aria labels, placeholders, dialog defaults); the rest of a primitive's copy comes from props.

## Consequences

New pages compose existing primitives. Reviewers can reject a page that invents its own field, modal, or formatter. The legacy `Dashboard` primitives are removed after migration.
## Follow-up hardening (2026-11-29)

- Every dashboard, auth, profile, and setup page uses `PageHeader`; headings remain text-only. `PageHeader` itself owns the only page-title `<h1>`, alongside the dashboard navbar title and the documented Welcome/Error/Public marketing heroes.
- Status labels and tones live in `Utils/status.ts`; `Badge` renders them. Cashier shift, stock opname, aging bucket, dine order, sales return, purchasing, receivable, payable, and campaign statuses share one source.
- Report summary cards use `Components/Reports/SummaryCard`. Entity cards may keep local layout but use `UI/Card` as their shell.
- `Utils/format.ts` owns currency, number, percentage, date, datetime, and time formatting. Local formatter definitions are not allowed.
- App chrome lives in `Components/App`; the old `Components/Dashboard` primitive folder and Breeze component set are removed.
- Common action labels use `common.buttons.*` from `react-i18next`; `id` and `en` locales stay key-for-key aligned.
- `architecture.test.ts` enforces UI import boundaries, PageHeader adoption, shared formatters/statuses, no raw form controls, no raw tables outside the UI layer, no legacy imports, no native blocking dialogs, no raw modal shells outside UI/layouts, locale parity, and removal of dead legacy files.
- Every application, detail, report, and editable line-item table uses `UI/Table` primitives (`Table.Card`, `Table.Thead`, `Table.Tbody`, `Table.Tr`, `Table.Th`, `Table.Td`, `Table.Empty`). Numeric and action columns use `align`.
- Accepted exceptions remain print-only templates (`PrintInvoiceView`), the static public Contributing table, WebUSB/ESC-POS byte encoding, popup print, camera mount, the SVG floor map, the custom keypad, multiple-value native selects, and marketing/error hero headings.

## Follow-up hardening (2026-12-07)

- Fase 4 i18n complete: every user-facing string in `Pages`, `Components`, `Layouts`, and render-side utils resolves through `react-i18next`; only brand names, author credit, static code samples, and database-provided names stay literal.
- `Utils/status.ts` stores i18n keys, not labels. `statusMeta(statusMap, value, t)` and `voucherStatus(voucher, t)` translate at the call site, so all badge statuses across modules follow the active locale. Status keys live in the `status.*` namespace.
- `Utils/escpos.ts` uses the shared i18n instance for receipt labels and printer errors, since it is not a React component.
- `Components/Reports/insightsConfig.ts` stores label keys; helper `coverageStatusLabel`/`promoStatusLabel` translate them. Pricing rule constants store keys consumed by `t(option.key)`.
- New locale keys are added to `id.json` and `en.json` together; `architecture.test.ts` keeps the two files key-for-key aligned.

## Follow-up hardening (2026-12-07, fase 5)

- `Utils/format.ts` derives its locale from `i18n.language`: `en` formats as `en-GB` (day-first dates, 24-hour time), every other language as `id-ID`. Formatters are cached per locale and options.
- Currency stays `IDR` with `currencyDisplay: "narrowSymbol"`, so both languages show `Rp`; grouping follows the active language.
- Direct `Intl.NumberFormat`/`Intl.DateTimeFormat`/`toLocale*` with an explicit locale is allowed only in `Utils/format.ts`, `Components/UI/DateInput.tsx`, and `Pages/Public/Roadmap.tsx`. The architecture test enforces this allowlist.
- Count-based translation keys use i18next plural suffixes (`_one`/`_other`); Indonesian supplies identical forms, English supplies singular/plural text.
- Tables and detail views use `formatDate`/`formatDateTime`/`formatTime`; raw ISO timestamps are not rendered.

## Follow-up hardening (2026-12-07, fase 6)

- Template literals are UI text too: aria labels, icon-button labels, confirm-dialog descriptions, and interpolated page titles use `t()` with interpolation, not string concatenation.
- Interpolated text nodes use a single translated key with interpolation; count-based text uses plural suffixes.
- Help paragraphs and settings guidance use module `*Hint` keys in both locale files.
- `Services/http.ts` uses the shared i18n instance for its fallback error; services and non-React utilities import `i18n` directly when they cannot use a hook.
- `architecture.test.ts` scans string/template literals for a curated Indonesian word list (excluding locale files, tests, comments, CSS classes, route names, and i18n keys) and fails on new hardcoded UI text.

## Follow-up hardening (2026-12-07, fase 7)

- Document lists render a table at `sm` and above and a card list below it: `Table.Card` gets `className="hidden sm:block"`, the card list gets `sm:hidden`.
- Mobile cards are one `Link` per document to its detail page; the card shows the document identity, status badge, party, and document-specific metadata. Lists never duplicate detail actions.
- Card lists mirror the table empty copy with the same i18n key. Desktop columns, filters, and pagination stay unchanged.
- New card fields use singular labels (`common.labels.customerSingular`, `suppliers.singular`) even when the desktop table header uses the plural noun.

## Follow-up hardening (2026-12-09, modern theme pilot)

- The application now has **two UI systems** with one shared backend: the existing classic Inertia pages under `Pages/`, `Layouts/`, and `Components/`, and an opt-in modern theme under `Themes/Modern/`.
- The classic theme remains the default for every account and every guest. A user opts in from `dashboard/appearance`; the choice is stored on the authenticated user as `appearance_theme`, `appearance_mode`, `appearance_color`, and `appearance_font`.
- Controllers still name logical pages. `App\Support\Appearance\Appearance::page()` swaps only registry entries in `config/appearance.php` (`Dashboard/Index`, `Dashboard/Products/Index`, `Settings/Appearance`) to `Themes/Modern/Pages/...`. Every other page keeps its classic component and complete classic layout, so fallback never nests two shells.
- `resources/js/app.tsx` and `resources/js/ssr.tsx` resolve both page roots. The modern resolver is deterministic per response; there is no per-request global theme state. The Blade root stamps `data-appearance-theme` from the resolved page component, not the account preference, so the document identifies the rendered layout.
- Appearance changes are saved first, then a full document navigation reloads the bundle, styles, and layout. The modern mode (`light`/`dark`/`system`) is rendered from server data; both layouts derive dark mode from the account mode in `ThemeSwitcherContext`, with `system` following changes to `prefers-color-scheme`. The Blade preload applies the same rule. The classic toggle saves an explicit mode on the account; guest toggles use `localStorage`.
- Modern styles live in `Themes/Modern/styles/modern.css` and are scoped under `.modern-theme`; a `.modern-theme-tokens` companion carries variables into Headless UI portals without painting the page shell. Modern primitives are separate from `Components/UI` and do not import classic primitives as their visual base. Shared formatting, i18n, authorization, and domain utilities remain shared.
- The architecture test now documents the second UI system: the modern `PageHeader` and `Table` are explicit exceptions for heading/table ownership, and `Themes/Modern/` is allowed to own dialog shells.
- The pilot includes the modern shell, dashboard, product list, and appearance settings. POS, public pages, auth, setup, print, and the rest of the dashboard remain classic until each domain is migrated explicitly.


## Follow-up: account-wide appearance

- The account theme applies to all authenticated dashboard layouts and the POS shell. Ordinary dashboard pages keep their existing components, but `Layouts/DashboardLayout` selects the modern shell when requested. The existing registry selects specialized modern page implementations, not a different theme for unregistered pages.
- Shared semantic tokens and a scoped compatibility stylesheet adapt existing controls and portalled dialogs. Primary Tailwind colors resolve from the theme palette; classic retains its original defaults. Print layouts and guest pages keep their own rendering context.
- This supersedes the pilot's full classic-layout fallback. Existing components with hardcoded colors need verification as they are changed; styling compatibility is not a substitute for checking every state and workflow.


## Follow-up: Cafe Noir dan alur produk Modern

- `cafe` adalah preset warna opsional yang memakai emas Cafe Noir. Preferensi warna yang tersimpan tetap dihormati; perubahan palet tidak memigrasikan pilihan akun.
- Permukaan Modern memakai warna netral dalam mode terang dan gelap. Layout dashboard menonjolkan penjualan hari ini, transaksi terbaru, dan stok menipis.
- Registry Modern juga mencakup `Dashboard/Products/Create` dan `Dashboard/Products/Edit`. Kedua halaman memiliki shell dan header Modern, sementara operasi dan bagian form produk tetap dipakai bersama selama migrasi domain.
- POS menggunakan shell dan tata letak Modern yang scoped, tetapi logika transaksi dan komponen domain masih digunakan bersama. Migrasi semua domain menjadi UI Modern khusus tetap merupakan pekerjaan lanjutan.
- Dashboard Modern menggunakan panel ringkasan penjualan dan target sebagai komposisi khusus halaman: keduanya menggabungkan beberapa nilai dan tindakan visual, sehingga menjadi pengecualian dari `StatCard` generik untuk satu metrik.

## Paket 6 — evaluasi dan kesiapan rollout (2026-12-12)

- Pilot selesai secara operasional: verifikasi browser, tes fokus, typecheck, lint, vitest, dan build client+SSR semuanya lulus tanpa regresi klasik. Catatan lengkap di `.scratch/modern-theme/issues/02-verifikasi-risiko.md`.
- Tema klasik tetap default. Tidak ada perubahan default otomatis; keputusan modern-as-default menunggu seluruh domain dimigrasikan (paket 7).
- Inventaris halaman/alur dan urutan migrasi per domain ada di `.scratch/modern-theme/issues/01-inventaris-migrasi.md`; POS tetap paket tersendiri.
- Risiko yang dicatat: lapisan `legacy.css` perlu verifikasi per state saat domain dimigrasikan; `modern.css` dimuat per komponen (bukan global) sehingga deploy baru harus diuji terhadap service worker/asset lama.

## Paket 7 — migrasi domain 1 (master data, 2026-12-12)

- Domain 1 (Categories, Customers, Suppliers, PricingRules, Modifiers, Access) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap menjadi fallback untuk akun klasik.
- Form bersama yang belum dimodifikasi penuh (PricingRules) dibungkus `modern-legacy` melalui wrapper `Themes/Modern/Components/PricingRules/PricingRuleEditor`, mengikuti pola `ProductEditor`; `Form.tsx` dipindah ke `Components/PricingRules/PricingRuleForm.tsx` agar bisa diimpor dari kedua tema.
- Primitive Modern baru: `Select`, `Textarea`, `EmptyState`, `ConfirmDialog`; `DialogShell` mendukung ukuran `2xl`. Arsitektur test tetap menjadi penjaga: modern UI tidak mengimpor `Components/UI` kecuali `cn`, dan halaman modern tidak memakai `<button>` mentah.
- Kontroler domain me-resolve komponen lewat `Appearance::page()` sehingga resolver tema berlaku konsisten; POS tetap paket tersendiri.

## Paket 7 — migrasi domain 2 (stok, 2026-12-12)

- Domain 2 (StockOpnames, StockTransfers, StockMutations, GoodsReceivings) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Primitive Modern `DateInput` ditambahkan (Popover kalender, mode date/datetime, navigasi keyboard grid) — self-contained dengan token modern, tanpa impor `Components/UI` selain `cn`, sehingga tetap lolos architecture test.
- Status `Utils/status` memakai tone klasik (`slate`/`primary`); halaman modern memetakan tone via `modernTone` (slate→neutral, primary→accent) alih-alih mengubah util bersama.
- Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1 dan 2.

## Paket 7 — migrasi domain 3 (purchasing, 2026-12-12)

- Domain 3 (PurchaseOrders, SupplierReturns, Payables) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Primitive Modern `Card` receiving `ref` via `forwardRef` agar print area (Payables preview) dapat direferensikan tanpa membongkar Card.
- Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–3 (378 assertions).

## Paket 7 — migrasi domain 4 (keuangan, 2026-12-12)

- Domain 4 (Receivables, Aging, DiscountApprovals) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Receivables Index modern mempertahankan perilaku tab list/aging (fetch `receivables.aging` saat tab aging dibuka) — perilaku bisnis tidak berubah.
- Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–4 (426 assertions).

## Paket 7 — migrasi domain 5 (CRM, 2026-12-12)

- Domain 5 (CrmCampaigns, CrmReminders, CustomerSegments, CustomerVouchers) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Form bersama (Form.tsx per grup) di-migrasi penuh ke primitive Modern — tidak memakai `modern-legacy` karena form adalah inti alur CRM.
- Primitive baru: `SearchInput` (modern, self-contained), `DateTimeInput` (wrapper `DateInput` modern, mode datetime).
- Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–5 (490 assertions).

## Paket 7 — migrasi domain 6 (F&B, 2026-12-12)

- Domain 6 (DineIn Areas/Tables/Orders, Kitchen Index/Stations) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Komponen bersama yang kompleks (FloorMap, BillDrawer, TableFormModal, TableFilters, OpenTableModal, StationTabs, TicketCard) dibungkus `modern-legacy` — komposisi drag-and-drop/polling/print presisi dipertahankan, sementara shell, list, empty state, dialog, dan aksi dirender native Modern.
- Primitive baru: `PromptDialog` (via `DialogShell`); `Field` gains `required`.
- Kontroler domain resolve via `Appearance::page()`; registry bertambah 5 entri.

## Paket 7 — migrasi domain 7 (Users/Roles/Permissions, 2026-12-12)

- Domain 7 (Users Index/Create/Edit, Roles Index, Permissions Index) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Form Users Create/Edit digabung jadi komponen bersama `Themes/Modern/Components/Users/UserEditor` (pola `PricingRuleEditor`) — satu form, dua mode (create/edit) via prop `user`.
- Primitive baru: `Label`, `Fieldset` (modern).
- Kontroler Admin (User/Role/Permission) resolve via `Appearance::page()`; registry bertambah 5 entri.

## Paket 7 — migrasi domain 8 (Reports, 2026-12-12)

- Domain 8 (Reports Sales/Profit/Insights) memiliki halaman Modern khusus terdaftar di `config/appearance.php`; halaman klasik tetap fallback.
- Primitive/komponen baru: `Combobox` (modern, kontrak identik dengan klasik), `SummaryCard` (modern, gradient token).
- Insights (komposisi 11 komponen chart/tables bersama) dibungkus `modern-legacy` — presisi chart dipertahankan; shell, header, filter toggle, dan summary dirender native Modern.
- Kontroler Reports resolve via `Appearance::page()`; registry bertambah 3 entri.

## Paket 7 — POS (2026-12-12)

- POS adalah paket tersendiri (shift, cart, offline sync, pembayaran, cetak, touch target). POSLayout sudah menukar ke modern `POSHeader` + shell `modern-theme modern-legacy` untuk user modern; `modern.css` punya seksi POS khusus.
- Index + History modern melalui POSLayout. Halaman Print (invoice) kini theme-aware via `normalizeAppearance` + wrapper `modern-theme modern-legacy` + `data-m-mode/color/font` — sebelumnya bare tanpa layout.
- 23 komponen POS klasik diremapa via `modern-legacy` (legacy.css) + `.modern-theme .pos-*` CSS overrides; ProductGrid/PosSummary/PosMobileTabs punya hook `pos-*` langsung.
