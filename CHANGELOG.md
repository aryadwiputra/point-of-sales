# Changelog

All notable application releases are listed here. Git tags using the same
`vMAJOR.MINOR.PATCH` version are the authoritative release identifiers.

## [Unreleased]

### Added

- **Kanal order (Fase E v3.4)** — `transactions.source` (`pos` | `dine_in` | `api`)
  menandai asal order: checkout POS = `pos` (default), settlement dine-in =
  `dine_in`, order API eksternal (marketplace) = `api`. Backfill transaksi lama
  dari dine bills menjadi `dine_in`. Filter kanal di Riwayat Transaksi (web +
  API `/api/v1/transactions?source=`) dan badge kanal di tabel/daftar.
  Webhook `transaction.completed` + audit log membawa field `source`.
  Fondasi arah v3.4 "Integrasi e-commerce" (kanal order).
- **Resolusi konflik offline dapat di-action (Fase F v3.4)** — endpoint
  `POST /api/v1/pos/transactions/{uuid}/resolve`:
  - `keep_server`: salinan server menang, record antrean dilepas.
  - `override`: payload pengganti meng-update transaksi server — qty, harga baris,
    stok gudang + agregat dengan mutasi stok, profit, pajak, total, dan fingerprint
    (dicocokkan dengan `CheckoutFingerprint::fromSyncPayload` sehingga flush
    berikutnya tidak conflict ulang).
  - Kartu antrean POS: tombol **Pakai Server** baru; Ubah qty/Buang yang kini
    benar-benar menyelesaikan konflik (sebelumnya override hanya mengubah payload
    lokal lalu conflict berulang).

## [v3.3.0] - 2026-12-21

### Added

- **Offline observability & retry queue (Fase A v3.3)** — Antrean sinkronisasi offline
  kini terlihat dan dapat diintervensi dari POS:
  - `OfflineQueuePanel` di kolom cart: ringkasan pending/syncing/failed/conflict +
    waktu sinkron terakhir; daftar record failed/conflict dengan tombol per record.
    Panel tersembunyi saat antrean kosong.
  - Backoff eksponensial (30s x2^n, cap 10m) via `backoffDelayMs` + `canAutoRetry`;
    percobaan manual direset dan record failed dapat "Coba lagi".
- **Master data offline lebih luas (Fase B v3.3)** — POS kini punya cart lokal penuh:
  menambah produk, mengubah qty, dan checkout berjalan offline (`_offline_cart`,
  persistensi IndexedDB, cart dikosongkan setelah masuk antrean). Master data
  (kategori, member, supplier, region) di-cache dengan TTL 24 jam; region ±84rb baris
  di-fetch sekali via `regions.all`. Form tambah pelanggan POS mendapat cascade
  wilayah provinsi→kab→kec→desa dari cache (fallback server). Pricing offline tanpa
  promo engine (total dari harga unit). Cart lokal tidak punya hold (online-only).
- **Kurir pengiriman + konektor akuntansi (Fase C v3.3)** — Integrasi ekosistem:
  - **Kurir**: kolom `transactions.courier`; settings per outlet (`courier_name` +
    `courier_default_fee`, halaman `dashboard/settings/courier`). POS mengisi ongkir
    otomatis saat order Diantar + input nama kurir. Label pengiriman mencetak nama
    kurir; webhook `transaction.completed` membawa field `courier`.
  - **Konektor akuntansi**: ekspor jurnal Excel double-entry (`export.journal`) —
    penjualan (debit Kas/Bank/Piutang vs kredit Penjualan + PPN Keluaran) dan
    pembelian (debit Persediaan vs kredit Utang Dagang + Kas). Tombol "Ekspor Jurnal"
    di Riwayat Transaksi mengikuti filter tanggal/warehouse.
- **Ekosistem pengembang (Fase D v3.3)** — Sandbox API + plugin + tooling:
  - **Mekanisme plugin**: `plugins/` (PSR-4 `Plugins\`) + registry `config/plugins.php`
    + `PluginServiceProvider`. Plugin menambah endpoint, event, dan tema.
  - **Plugin contoh resmi** `HelloWorld`: endpoint `GET /api/v1/hello-world`
    (counter hits), event `HelloWorldEvent`, dan tema appearance `hello` yang
    teregistrasi dinamis (shared prop `appearanceThemes`; form appearance
    klasik & modern merendernya).
  - **Tooling**: `composer run qa` (test → pint → lint → typecheck → vitest → build)
    + `docs/contributing.md` (setup, gerbang kualitas, konvensi, QA matrix, plugin).
  - Scramble try-it sudah aktif; endpoint plugin ikut terdokumentasi otomatis.

## [v3.2.0] - 2026-12-20

### Added

- **Paket 9: migrasi tema Modern untuk 30 halaman klasik-only** — Settings (Store, Target,
  Payment, Printer, Whatsapp, Loyalty, BankAccounts, BankAccountForm, Units, PriceLists,
  PriceListItems, Webhooks, Outlets), Members (Index/Create/Edit/Show + form bersama),
  SalesReturns (Index/Show/Create + form bersama), Profile, CashierShifts (Index/Show), dan
  AuditLogs (Index/Show). Primitif baru: `Switch`, `StatCard`, `Radio`, dan `Repeater` modern;
  helper `modernTone`. Registry `config/appearance.php` kini 91 entri; `Appearance::page()`
  dipakai seluruh controller domain ini. QA browser (desktop/mobile, light/dark, ID/EN) lulus.
  Commit: `d95ca97`, `169868c`, `3012f6f`, `89a6cd5`.

- **Setup wizard: single vs multi-branch mode.** Step 3 now asks whether the business is one
  branch (default — the outlet is created automatically from the store name as `UTM`, with no
  branch inputs at all) or several, each with its own warehouse. Aimed at home-run UMKM that
  never had branches to begin with.
- **Per-branch "also serves sales" checkbox** controlling `outlets.is_sales_enabled`, so a
  branch can exist as warehouse/central kitchen only (no cashier shift there).
- **Indonesian region master data** in `DatabaseSeeder` via a new `RegionSeeder`
  (`laravolt/indonesia`): 38 provinces, 514 regencies, 83,762 villages. Customer and member
  forms had empty region dropdowns before this.
- **`setup.gate` middleware** (`EnsureSetupGate`): until the wizard finishes, `/setup` is the
  only page that opens — landing, login, register, and the public marketing pages redirect to
  it. `setup.notinstalled` keeps blocking `/setup` afterwards.
- Wizard draft persistence: form data and current step survive a refresh via
  `localStorage` (`setup:wizard-draft`), cleared on successful submit.
- **Webhook event API (outbound webhooks)** — `laneLater` item "Webhook event API".
  Admin-managed endpoints (`/dashboard/settings/webhooks`, API `/api/v1/webhooks`, abilities
  `webhooks-access|create|update|delete`) subscribe to `transaction.completed` (POS checkout and
  dine-in bill settlement) and `stock.updated` (every `StockMutationService` mutation). Deliveries
  are queued (`DeliverWebhookJob`), signed with `X-Webhook-Signature: sha256=HMAC(timestamp.body)`,
  retried up to 3 attempts, and logged in `webhook_deliveries`. Closes the `laneLater` roadmap
  item "Webhook event API".
- **CSP enforced + legacy single-outlet bypass default off** (`laneNow` post-release items).
  `SecureHeaders` now sends `Content-Security-Policy` instead of report-only; inline scripts
  (Ziggy, Inertia bootstrap, theme bootstrap, JSON-LD) stay covered by `'unsafe-inline'`.
  `SECURITY_LEGACY_SINGLE_OUTLET_BYPASS` now defaults to `false` — unassigned users need an
  outlet assignment; existing single-outlet installs can set the env back to `true` as an
  escape hatch. Test suites default the bypass on via `Tests\TestCase` so feature tests keep
  exercising legacy behaviour; the two outlet-gate tests set it explicitly.
- **User density control** (`laneNow` post-release item). Accounts now carry an
  `appearance_density` preference (`comfortable` default, `compact` opt-in), following the
  existing appearance pattern: additive `users` column, validated request, shared props, and
  `data-appearance-density` stamped in the Blade bootstrap and `ThemeSwitcherContext`. The
  modern Appearance dialog gains a **Kepadatan** (Density) fieldset (Normal/Padat) with the
  preview honouring the choice. Modern shells (dashboard + POS) receive `data-density` and
  `modern.css` tightens main padding, card header/body (via `m-card-header`/`m-card-body`
  markers), and table cells when compact; the classic theme is untouched. Verified:
  `AppearancePreferenceTest`, full suite, build, browser QA.
- **Split payment offline** (`laneNow` post-release item). Offline checkout now accepts
  split payments: the offline payload carries `tenders` (max 2, same shape as the online
  checkout) and the sync endpoint forwards them to the existing `CheckoutService` tender
  normalization, producing a `split` transaction on flush. `CheckoutFingerprint` now includes
  tenders so a same-`client_uuid` retry with different tenders reports `conflict`, and an
  identical retry stays `duplicate`. The "split unavailable offline" guard is removed;
  `docs/features/offline-mode.md` and `docs/features/pos-transactions.md` updated.
- **Sales return exchange** (`laneNow` post-release item). Return drafts now carry per-item
  exchange fields (`exchange_product_id`, `exchange_qty`, `exchange_unit_price`). Completing a
  return restocks the returned item and decrements the replacement product in the same
  transaction/warehouse (one `DB::transaction`, atomic); the price difference
  `(replacement − returned unit price) × exchange qty` feeds the settlement amount (cash refund
  or store credit). Exchange qty must not exceed return qty; zero replacement stock rejects the
  completion. The return form gains "Tukar dengan" + "Qty Tukar" columns and
  `docs/features/sales-returns.md` documents the flow.
- **Camera barcode scanner for mobile POS** (`laneNow` post-release item). A **Scan Kamera**
  button sits next to the POS search bar (`resources/js/Components/POS/CameraBarcodeScanner.tsx`,
  powered by the already-installed `html5-qrcode`). It opens a rear-camera modal on demand,
  decodes EAN/UPC/CODE/QR barcodes, and feeds the decoded code to the same handler as the
  keyboard-wedge scanner (product add, modifier prompt, stock check). Camera starts only while
  the modal is open; permission denied / no camera shows a friendly message and keyboard-wedge
  scanning stays unaffected.
- **Audit log coverage for master data** (`laneNow` post-release item). Category, customer,
  supplier, member, customer segment, unit, outlet, warehouse, and modifier group/option CRUD
  now record `*.created/updated/deleted` audit entries with before/after payloads; manual
  webhook delivery retry is audited too. New test `tests/Feature/AuditLogs/MasterDataAuditTest.php`
  covers every audited entity.
- **Manual webhook retry** — `laneNext` roadmap item (post-release). Each delivery in the
  "last 20 deliveries" list on Settings → Webhook can be resent manually via the **Retry**
  button (`POST /dashboard/settings/webhooks/deliveries/{delivery}/retry`, permission
  `webhooks-update`). Attempts reset to zero so the manual retry gets a full quota; delivered
  rows are rejected. Every manual retry is recorded in the audit log
  (`webhook_delivery.retried` / module `webhook_deliveries`).
- **Extended customer portal** — `laneLater` item "Portal pelanggan lanjutan". Each customer
  gets a permanent `portal_token` (UUID v4, generated on create and backfilled lazily) and a
  public page at `/portal/customers/{token}` showing vouchers (active first), loyalty points
  history, and order history linking to each invoice. Customer and member detail pages gain a
  "Salin Link Portal" button. Closes the `laneLater` roadmap item "Portal pelanggan lanjutan".
- **Modifier ingredient cost (HPP per modifier)** — `laneLater` item "HPP per modifier".
  Modifiers gain a `cost` column (ingredient cost per selected option), captured in all three
  snapshot tables (`cart_modifiers`, `transaction_detail_modifiers`,
  `dine_order_item_modifiers`) so historical receipts stay accurate. Checkout line COGS now
  adds `sum(modifier cost) × qty`; dine-in `unit_cost` folds in the item's modifier cost. The
  option form in Modifier Menu has a "Biaya Opsi" field. Profit reports are now accurate for
  F&B lines with modifiers.
- **Network thermal printing** (`laneNext` #3). Printer mode is now selectable in
  Settings > Printer: `usb` (WebUSB, Chromium) or `network` (TCP/IP). In network mode the
  receipt is printed server-side — `POST /dashboard/transactions/{invoice}/print/network`
  runs `ThermalPrintService::generateReceiptText` through a new `NetworkPrintService`
  (`fsockopen` to host:port, default 9100) — so Firefox/Safari and Windows machines without
  a USB driver can print. `printer_mode`/`printer_host`/`printer_port` are per-outlet
  settings exposed via `SharedProps.printerSettings` and the v1 settings API; `escpos.ts`
  gained `setPrinterMode()` and routes network prints to the server endpoint. Closes the
  `laneNext` roadmap item "Cetak thermal via jaringan".
- **Receivable payment approval.** Payments above `receivable_payment_approval_threshold` are
  stored as `pending` and leave the receivable balance untouched until a manager approves or
  denies them (`receivable-approvals.pending|approve|deny`, ability
  `receivables-approve-payments`). The balance is now recomputed from `approved` payments only,
  so pending and denied rows never inflate a paid receivable. The API returns `202` with
  `pending_approval: true` when a payment awaits review. This closes the `laneNext` roadmap
  item "Approval pembayaran piutang".
- **Dine-in online payment from the table QR menu.** `dine_in_pay_online_enabled` now drives a
  "Bayar Online" button on the QR menu; when active, `/dine/{token}/order` accepts
  `payment_option: pay_online`, charges the outlet's QRIS/Midtrans/Xendit gateway, and stores the
  payment link on the order. The order status page shows a "Bayar Sekarang" button to it. A bill
  whose every order was prepaid settles as paid without a second tender. This closes the
  `laneNext` roadmap item "Pembayaran online dine-in".
- `categories` and `products` gained `is_active` (and `categories.sort_order`), fixing a latent
  500 in the QR menu that filtered both tables on a column that never existed.

### Changed

- **Outlet and warehouse settings merged into one "Cabang & Gudang" page** at
  `/dashboard/settings/outlets`; `/dashboard/settings/warehouses` now redirects there and the
  sidebar shows a single **Cabang & Gudang** menu item (any user with `outlets-access` or
  `warehouses-access` can open it). Each outlet card lists its warehouses with full
  type/address details, warehouse type labels are now **Gudang Utama / Gudang Cabang / Gudang
  Stok**, the main warehouse type is read-only (and rejected server-side if changed), and new
  warehouses created from the page are always attached to the selected outlet.
- **Setup wizard no longer asks for the main warehouse code and name.** Both are derived per
  branch mode: single-branch creates outlet `UTM` + `main` warehouse `WH-UTM` from the store
  name (no `PUSAT`), while multi-branch creates the `PUSAT` outlet/warehouse + branch pairs.
  The five fields on the account step became three, and the step is labelled "Admin Account"
  (was "Admin Account & Warehouse").
- `POST /setup/language` moved outside the setup gates so the language choice still persists
  after setup completes; it now writes the session, the user's `locale`, and a server-side
  cookie, matching `LanguageController`.
- Setup success now flashes `status` (what the login page reads) instead of `success`, so the
  "Setup complete!" banner actually appears.

### Fixed

- Warehouse edit forms showed the type dropdown as "Cabang" instead of the real type: the
  warehouse list query omitted `type`/`address`/`phone`/`sort_order` columns, so the select
  fell back to its first option. Full warehouse columns are now returned.
- **Setup single-branch mode no longer leaves a duplicate `PUSAT` location.** `DatabaseSeeder`
  no longer pre-creates a `PUSAT` outlet/warehouse; single mode now creates exactly one sales
  outlet (`UTM`) + one `main` warehouse (`WH-UTM`, "Gudang <store name>"), with no separate
  `PUSAT`. Multi mode updates a stale `PUSAT` name to the store name, and branch codes `PUSAT`
  are rejected by validation. Tests seed `DatabaseSeeder` before setup to cover the real
  fresh-install state.
- Wizard language toggle no longer reverts on refresh: an effect that re-applied
  `props.locale.current` was reverting every in-page switch. Language changes now also update
  `<html lang>` immediately.
- Wizard draft always stored `step: 0` — `readDraft()` puts `step` inside `data`, and
  `{ step, ...data }` let the stale value overwrite the real one.
- Central warehouse lookup matches on `code` instead of `outlet_id`, which is null on a fresh
  database and made `updateOrCreate` insert a duplicate `PUSAT` row against the unique index.

### Docs

- New `docs/features/setup-wizard.md`: the two-way gate, all five steps, branch modes, what
  `store()` creates, idempotency, and the language mechanism.
- `docs/architecture-overview.md`: corrected controller paths, page/migration counts, the
  reversed `setup.notinstalled` description, added `setup.gate` and `api_step_up`, and seven
  missing services.
- `docs/screenshots.md`: all 33 image paths were broken (`screenshots/` → `../public/screenshots/`).
- Extension drift fixed across the docs (`.jsx`/`.js` → `.tsx`/`.ts`); `AGENTS.md` now documents
  `npm run typecheck`, the real `.github/workflows/deploy.yml`, and the absence of `scripts/`.
- `docs/feature-index.md` and `docs/README.md` index every feature doc (previously
  `api-integration.md`, `cashier-shifts.md`, `multi-outlet.md`, and others were unlisted), the
  malformed Modifiers row is fixed, ADR 0003/0004 are linked, and v3.1.0's duplicated
  changelog bullets are removed.

## [v3.1.2] - 2026-11-29

### Added

- **Demo accounts panel on the login screen**: five Cafeatrya demo accounts with roles and outlet access, one-click autofill of the login form, and a note that the demo dataset resets daily at 00:00 WIB. Bilingual (id/en) strings included.
- Scheduled demo reset: the public demo instance runs `php artisan seed:demo --force` every midnight WIB via cron.

### Changed

- Demo instance `.env` hardened for production (`APP_ENV=production`, `APP_DEBUG=false`).

## [v3.1.1] - 2026-11-29

### Changed

- **Demo dataset rebuilt for F&B**: the demo now follows one brand, Cafeatrya, a coffee shop and eatery with three Bogor outlets (Tajurhalang, Cibinong, Bogor Tengah) plus a central kitchen. The mixed retail catalogue is gone; the demo ships 47 menu items across coffee, non-coffee, snacks, mains, desserts, raw materials, and retail, along with modifier groups, kitchen stations and KDS routing, multi-area dine-in tables, batch expiries, composite recipes, cross-outlet transactions, catering receivables, and Bogor suppliers and customers.
- Demo menu photos are now curated local files in `database/seeders/assets/menu/` with a `CREDITS.md` manifest, so `seed:demo` runs offline instead of downloading images from Unsplash.
- Demo store settings use `updateOrCreate`, so re-seeding refreshes the store profile instead of keeping stale values.
- `docs/demo-data.md`, `docs/getting-started.md`, `docs/multi-outlet.md`, `README.md`, and `AGENTS.md` describe the Cafeatrya dataset and the new `TJH`/`CBN`/`BGT` outlet codes and staff accounts.

### Fixed

- Receipt, invoice, and shipping PDFs eager load transaction detail modifiers; printing a document no longer throws `LazyLoadingViolationException` with lazy loading disabled.

## [v3.1.0] - 2026-11-29

### Added

- **Kitchen Display System**: kitchen stations with category and per-product overrides, kitchen roles and permissions, ticket generation from dine-in rounds, takeaway, and delivery checkouts, a live KDS board, and station administration screens.
- **Dine-in sessions and bills**: a table session now holds multiple order rounds that accumulate into one bill, cashiers can send a POS cart to an existing bill, and voiding a round cancels its kitchen ticket.
- **Menu modifiers**: modifier groups, product assignments and per-product overrides, a modifier picker in the POS cart, and modifier/note support in the web and REST checkout payloads.
- **REST API v1**: versioned controller and route layout for the public API, plus `api_step_up` middleware and a password-confirmation endpoint for sensitive operations.
- **Brand identity**: Dikasir "Nota Centang" logo (horizontal, stacked, symbol, wordmark), favicons, PWA icons, and brand guidelines; the new lockup replaces the previous mark across app chrome, auth screens, and the landing page.
- **Bilingual public site**: Indonesian and English translations for the landing page and the features, documentation, roadmap, and contributing pages, with theme and language toggles that persist in the browser.
- **SEO and attribution**: per-page titles, descriptions, canonical URLs and `hreflang` alternates; JSON-LD `SoftwareApplication`/`Person` structured data crediting the author; author links in the site footer and the dashboard sidebar.
- **Public roadmap timeline**: upcoming stages and shipped releases on a timeline grouped by year, expandable release cards, and the latest commit from the public repository.
- **Shared UI primitives**: field, select, date picker, table, badge, and modal components with architecture guard tests, adopted across the dashboard.
- `manager` role and `manager@gmail.com` demo account (scoped to outlets TJH + CBN) to demonstrate multi-outlet RBAC without super-admin privileges.
- `docs/demo-data.md` — single reference for the demo dataset, credentials, reset steps, and production-safety guidance. Linked from `README.md`, `docs/README.md`, and `docs/getting-started.md`.
- Demo seeder now seeds the full settings surface: store NPWP/NIB, default tax rate, printer, WhatsApp, discount-approval thresholds, and loyalty earn/redeem + tier thresholds.

### Changed

- **Backend structure**: dashboard controllers grouped into system/admin folders, API v1 controllers into versioned folders, form requests into domain folders, and report logic into query objects; shared stock-mutation queries and the checkout context/service are reused by web and API.
- **Frontend structure**: shared auth screens, layouts, and dashboard chrome; dashboard pages migrated to the shared primitives; `tailwind-merge` resolves conflicting utility classes; dark mode completed on shared surfaces.
- **Email verification disabled**: `User` no longer implements `MustVerifyEmail`; the `verified` middleware, verification routes/controllers, and `Auth/VerifyEmail` page are removed. The setup wizard and public registration now land users directly on the dashboard. `markEmailAsVerified()` remains available via the retained trait for seeders/tests.
- `DineInSettingsSeeder` now sets `dine_in_pay_online_enabled = 0` to match the enforced behavior (only `pay_at_counter` is accepted).
- `seed:demo` and `DemoSeeder` output now lists all three demo accounts with role and outlet scope.
- Landing page: dedicated workflow section, floating SaaS-style navigation and footer, official tech-stack logos, and smooth in-page anchor scrolling.
- Composer and npm metadata now describe Dikasir instead of the Laravel skeleton.

### Fixed

- POS cart falls back to a null unit for products without a base unit (#43).
- Content Security Policy no longer blocks Google Fonts or Vite dev origins.
- Composite product pricing eager-loads components, avoiding per-item queries.
- Custom date inputs no longer pass conflicting `Intl.DateTimeFormat` options.
- Dashboard document scrollbar, filter field labels, and dark-mode gaps on shared surfaces.

### Performance

- Report-supporting indexes added for the dashboard and report queries.

### Docs

- ADRs for layering, API decoupling, controller/request directories; architecture index, UI standards for tables, date pickers, and layouts.

### Added


### Changed


## [v3.0.3] - 2026-09-27

### Security

- **API token expiry fixed**: `config/sanctum.php` declared `expiration` twice, so the `null` value silently won and API tokens never expired. Tokens now honor `SANCTUM_TOKEN_EXPIRATION` (default 1440 minutes).
- **API authorization**: `/api/v1/pos/*` now requires the `pos-access` ability. Newly registered API tokens (which only carry `user:read`) can no longer reach POS endpoints. Existing mobile tokens must re-login to receive `pos-access`.
- **Privilege guards**: users can no longer delete their own account or remove the last super-admin, and the built-in `super-admin` role can no longer be edited or deleted.
- **Webhook verification**: Midtrans signature is now compared with `hash_equals` (constant-time).
- **Public endpoints**: portal routes are rate-limited and portal/invoice responses send `Cache-Control: no-store`; the WhatsApp service now requires `X-Service-Token` and binds to `127.0.0.1` by default.
- **Headers**: added production-only HSTS and a `Content-Security-Policy-Report-Only` baseline. `SECURITY.md` corrected to reflect actual header behavior (CSP is report-only, not enforced).
- **Configurable outlet fallback**: the legacy single-outlet authorization bypass is now gated behind `SECURITY_LEGACY_SINGLE_OUTLET_BYPASS` (default `true` to preserve behavior).

## [v3.0.2] - 2026-09-18

### Changed

- Refactor: `PosApiController::checkout()` now reuses `CheckoutService` instead of duplicating ~250 LOC of transaction creation, pricing preview, stock decrement, FEFO batch consumption, and receivable creation logic. API checkout behavior is unchanged; web and API flows now share the same code path through the `CheckoutContext` DTO.

## [v3.0.1] - 2026-09-18

### Added

- CI workflow now runs `php artisan test --compact` on every push and PR, so broken tests block merges before they reach `main`.
- `sentry/sentry-laravel` SDK installed; environment-ready for Sentry DSN. SDK stays inactive when `SENTRY_LARAVEL_DSN` is empty.
- `tests/Feature/Transactions/CheckoutServiceTest.php` covers cash-below-total rejection, exact-cash success, split-tender creation, and empty-cart 422.

### Changed

- Refactored: extracted the ~250 LOC `DB::transaction` closure from `TransactionController::store()` into a dedicated `App\Services\CheckoutService`. Controller now builds a `CheckoutContext` DTO, calls the service, and handles only post-commit side effects (discount approval, gateway tenders, redirect). Reduces controller complexity and makes the checkout core directly unit-testable.
- `docs/architecture-overview.md` updated with current counts (194 routes, 59 models, 97 migrations, 5 layouts) and middleware table including `abilities`, `setup.notinstalled`, `SetLocale`, `SecureHeaders`, `EnforceAbsoluteSessionLifetime`, and `HandleInertiaRequests`.
- `.env.example` now includes all environment variables actually consumed by `config/*.php`: `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, `XENDIT_SECRET_KEY`, `XENDIT_IS_PRODUCTION`, full `INERTIA_SSR_*` block, `SECURITY_BOT_GUARD_*` group, `SECURITY_SESSION_ABSOLUTE_LIFETIME_SECONDS`, `AUTH_PASSWORD_TIMEOUT`, optional mail/log keys, and `SENTRY_LARAVEL_DSN`.

### Performance

- Composite index `transactions (warehouse_id, created_at)` added to support dashboard revenue-trend queries at scale.

### Hygiene

- Deleted local `feature/split-payment` branch (already merged into development).
- Confirmed `bun.lock` already excluded from git tracking (per AGENTS.md).

### Notes

- No new migrations required; one added: `2026_09_18_000001_add_warehouse_created_at_index_to_transactions.php`.
- Sentry integration is installed but disabled until a DSN is provided; no production behavior change.

## [v3.0.0] - 2026-09-18

### Breaking

- Outlet context is now a first-class security and operational boundary. Existing installs must run `php artisan outlet:audit --strict` after upgrade; multi-outlet data isolation is enforced and arbitrary warehouse/outlet IDs are rejected where they were previously global.
- `warehouses.outlet_id` is required for new operational records. Records with `outlet_id IS NULL` are treated as legacy and remain readable only while a single active outlet exists.
- The cashier shift now requires a sales-enabled warehouse; `PUSAT` can no longer open a sales shift.

### Added

- Multi-outlet architecture: `outlets`, `user_outlets` assignments, `OutletAccessService` (`canUseWarehouse`, `canSellAtWarehouse`, `salesWarehousesFor`, `warehousesFor`, `defaultOutlet`, `accessibleOutlets`, `activeOutlet`), outlet switcher in the navbar, session-based active outlet with shift locking.
- Per-outlet settings with global fallback: store profile, printer/auto-print, payment settings, bank accounts, WhatsApp, sales target, pricing rules, price lists, dine-in areas/tables, customer vouchers, customer campaigns.
- Operational scoping for transactions, carts, returns, stock mutations, stock opname, stock transfers, purchase orders, goods receiving, supplier returns, API POS endpoints, and DineOrder table-vs-shift outlet validation.
- Reporting and dashboard scoped by accessible warehouses with single-outlet legacy fallback.
- Outlet lifecycle controls: create outlets, edit basic fields, deactivate, delete blocked when operational history exists; setup wizard creates the central `PUSAT` plus user-defined branch outlets.
- `php artisan outlet:audit` (read-only) and `--strict` (release gate) plus `php artisan outlet:legacy-audit` for warehouse-less record classification.
- Setup wizard now asks for branch outlets (code/name/warehouse code/name/optional address/phone) on a dedicated step.
- Demo seeding split: `php artisan migrate --seed` is production-safe and only provisions `PUSAT`; `php artisan db:seed --class=DemoSeeder --force` (or `seed:demo --force`) loads the canonical multi-outlet demo dataset.

### Changed

- `PUSAT` is central-only and not sales-enabled; cashier shifts and POS use sales-enabled branch warehouses.
- Per-receivable/per-payable access is derived from the source transaction/purchase-order warehouse/outlet; the ledger remains global.
- `docs/multi-outlet.md` documents the model and day-to-day operations; the rollout runbook is the second half of the same page.
- Demo data shifted to four outlets (`PUSAT`, `MAL`, `TKB`, `PUT`) with sales shifts/transactions only on branch warehouses.

### Notes

- Production rollout of an existing single-outlet install must follow `docs/multi-outlet.md` (Rollout section) including `php artisan outlet:audit --strict` before activating the second sales outlet.
- No new migrations are required for fresh installs beyond the outlet series shipped over recent releases; existing installs must run `php artisan migrate` before upgrading.

## [v2.11.0] - 2026-09-13

### Added

- Added split payments with up to two tenders per transaction.
- Added tender-level payment tracking, gateway webhooks, receipt output, and shift cash summaries.

### Improved

- Transaction exports now show individual tender methods for split payments.

### Notes

- Split payments are online-only in this release; split refunds remain cash refunds.

## [v2.10.6] - 2026-09-13

### Added

- Added `php artisan seed:demo` command for one-command full demo dataset regeneration (with `--force` to skip confirmation; truncates 19 tables).
- Demo accounts created by `UserSeeder` are now pre-verified, so seeded admin/cashier can log in without email verification.
- Added migration for `cashier_shifts.cash_in_total` / `cash_out_total` columns so fresh installs match the shift summary schema.

## [v2.10.5] - 2026-09-12

### Fixed

- Fixed cashier shift closing to persist only columns present in the shift schema.
- Added a full demo seeder that runs the required seeders in dependency order.
- Ensured demo products are linked to the primary warehouse before stock transfers.

### Improved

- Improved transaction customer selection responsiveness and desktop overflow handling.
- Reorganized order details and cash payment controls for faster checkout.
- Added dynamic quick cash amounts, exact-payment action, and clearer change feedback.

## [v2.10.4] - 2026-09-12

### Fixed

- Reused the seeded primary warehouse during first-install setup instead of attempting to create a duplicate `PUSAT` warehouse.
- Fixed setup wizard submission when transforming form data before posting.
- Added setup warehouse coverage for reuse, rename, duplicate validation, and versioned setup state.

## [v2.10.3] - 2026-09-12

### Fixed

- Stabilized the first-install setup wizard, localization, root redirect, and migration rollback behavior.

## [v2.10.2] - 2026-09-12

### Fixed

- Fixed guided-tour behavior and replay handling.

## [v2.10.1] - 2026-09-12

### Fixed

- Fixed walk-in checkout behavior and stabilized the related documentation.

## [v2.10.0] - 2026-09-12

### Added

- Added automatic receipt printing and ESC/POS WebUSB support.

## [v2.9.0] - 2026-09-12

### Added

- Added cashier shift cash movements, X/Z reports, and order types.

## [v2.8.0] - 2026-09-12

### Added

- Added offline transaction synchronization and dynamic QRIS support.

## [v2.7.0] - 2026-09-12

### Added

- Added tour replay and the setup checklist.

## [v2.6.0] - 2026-09-12

### Added

- Added guided tours for onboarding.

## [v2.5.0] - 2026-09-12

### Added

- Added the first-install setup wizard and unified local development command.

## [v2.4.0] - 2026-09-12

### Added

- Added dine-in QR menu and customer self-order workflow.
