# Architecture Overview

Kembali ke indeks dokumentasi: `docs/README.md`

## Stack

- **Backend:** Laravel 13 (PHP 8.3+)
- **Frontend:** Inertia.js 3 + React 19, Vite 5
- **Styling:** Tailwind CSS 3 (custom theme in `tailwind.config.js`)
- **Auth/RBAC:** Spatie Laravel Permission + Laravel Breeze
- **DB:** MySQL (default); SQLite in-memory untuk testing
- **Payment Gateways:** Midtrans, Xendit

## Struktur Area Penting

- `routes/web.php` — ~190+ route dashboard, public share, portal
- `routes/api.php` — webhook Midtrans & Xendit (tanpa auth), REST `/api/v1/*` master-data + POS
- `app/Http/Controllers/Apps/` — controller per modul dashboard
- `app/Http/Controllers/Api/V1/` — controller JSON; semua extend base `Controller`, tidak mewarisi controller Apps
- `app/Http/Requests/` — FormRequest per domain (validasi + `authorize()` untuk objek)
- `app/Actions/` — satu Action per write use case, pemilik `DB::transaction`
- `app/Data/` — DTO readonly yang diterima Action
- `app/Queries/` — read query per domain (filter, pagination, transform presentasi)
- `app/Enums/` — enum backed untuk status/tipe yang tersimpan
- `app/Policies/` — otorisasi objek
- `app/Events/`, `app/Listeners/`, `app/Jobs/` — event domain dan job antrian
- `app/Support/Inertia/SharedProps.php` — perakit shared props Inertia
- `app/Support/Appearance/Appearance.php` — validasi preferensi tampilan dan resolver halaman modern
- `app/Actions/Appearance/UpdateAppearanceAction.php` — simpan preferensi milik user login
- `app/Http/Controllers/Reports/` — controller laporan (sales, profit, insights)
- `app/Http/Controllers/Apps/Documents/DocumentController.php` — PDF documents
- `app/Http/Controllers/Public/PublicPortalController.php` — customer self-service (portal invoice & bayar piutang)
- `app/Http/Controllers/Public/Dine{Menu,Order}Controller.php` — QR order dine-in tanpa login
- `app/Http/Middleware/` — custom middleware
- `app/Http/Middleware/HandleInertiaRequests.php` — entry tipis; shared props dirakit `SharedProps`
- `app/Models/` — model Eloquent
- `app/Services/` — business logic yang dipakai lebih dari satu Action
- `app/Services/Payments/` — MidtransGateway, XenditGateway
- `resources/js/Pages/Dashboard/` — Inertia page components (~91 file .tsx di 31 subdirektori)
- `resources/js/Pages/Public/` — public Inertia pages (customer portal)
- `resources/js/Components/UI/` — presentational primitives (form controls, overlay, table, card, feedback)
- `resources/js/Components/App/` — dashboard chrome (sidebar, navbar, outlet/language switcher, notification)
- `resources/js/Components/{POS,DineIn,Kitchen,Receipt,Barcode,Brand}/` — domain composition
- `resources/js/Layouts/` — page shell klasik: POSLayout, DashboardLayout, PublicLayout
- `resources/js/Themes/appearance.ts` — kontrak/preset tampilan yang dipakai kedua tema
- `resources/js/Themes/Modern/` — layout, halaman pilot, komponen, token, dan style tema modern opt-in
- `resources/js/Utils/` — escpos (WebUSB), offlineDb (IndexedDB), tours (driver.js), authorization, format (currency/date/number)
- `database/migrations/` — 126 migration
- `database/seeders/` — seeder inti (PermissionSeeder, RoleSeeder, PaymentSettingSeeder, DineInSettingsSeeder, RegionSeeder) dan seeder demo/coverage (DemoOutletSeeder, UserSeeder, SampleDataSeeder, OperationalCoreSeeder, FeatureCoverageSeeder, FeatureDemoSeeder) yang dijalankan secara eksplisit

### Seeder

`DatabaseSeeder` menjalankan `PermissionSeeder`, `RoleSeeder`, `PaymentSettingSeeder`,
`DineInSettingsSeeder`, dan `RegionSeeder` (tanpa outlet/gudang — lokasi bisnis dibuat wizard `/setup`). Seeder
`DemoOutletSeeder`, `UserSeeder`, `SampleDataSeeder`, `OperationalCoreSeeder`,
`FeatureCoverageSeeder`, dan `FeatureDemoSeeder` bersifat opt-in untuk demo atau pengujian,
dan diorkestrasi oleh `DemoSeeder` (dijalankan lewat `php artisan seed:demo` atau
`php artisan db:seed --class=DemoSeeder --force`).

## Alur Request Umum

1. Route dashboard diproteksi `auth` + `permission` (email verification dinonaktifkan)
2. Controller menyiapkan data dari Model/Service
3. Inertia merender page React di `resources/js/Pages/Dashboard/**/*.jsx`
4. Permission user dishare ke frontend via `HandleInertiaRequests.php`
5. Frontend menggunakan permission untuk visibility tombol/menu

## Middleware

| Alias | Class | Fungsi |
|-------|-------|--------|
| `permission` | Spatie PermissionMiddleware | Proteksi route berbasis permission string |
| `role` | Spatie RoleMiddleware | Proteksi route berbasis role |
| `role_or_permission` | Spatie RoleOrPermissionMiddleware | Proteksi route role ATAU permission |
| `active_shift` | EnsureActiveCashierShift | Wajibkan shift aktif untuk operasi POS (cart, hold, checkout) |
| `step_up` | EnsureRecentPasswordConfirmation | Minta konfirmasi password untuk aksi sensitif (role/user CRUD, payment settings, bank accounts, payment confirmation) |
| `api_step_up` | EnsureApiStepUp | Konfirmasi password untuk endpoint API; jika kedaluwarsa balas JSON `423 Locked` (`step_up_required: true`), bukan redirect. Cache key `api_step_up:<route>`, timeout `auth.password_timeout` |
| `bot.guard` | EnsureBotGuard | Honeypot + timer anti-bot di form login/register/forgot-password |
| `registration.enabled` | EnsurePublicRegistrationEnabled | Matikan registrasi publik (default: off) |
| `setup.gate` | EnsureSetupGate | Blokir semua halaman kecuali `/setup` selama app_setup_completed=false (landing, login, register, halaman publik) |
| `setup.notinstalled` | EnsureNotInstalled | Blokir `/setup` dan redirect ke `/login` setelah app_setup_completed=true |
| `abilities` | CheckAbilities (Sanctum) | Cek token abilities untuk endpoint API master-data |
| `SetLocale` | (web group) | Prioritas locale: user column → session → cookie → Accept-Language (default `id`) |
| `SecureHeaders` | (web group) | Set X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy |
| `EnforceAbsoluteSessionLifetime` | (web group) | Paksa logout setelah session lifetime habis (`SECURITY_SESSION_ABSOLUTE_LIFETIME_SECONDS`, default 12 jam) |
| `HandleInertiaRequests` | (web group) | Inject shared props ke semua Inertia page |

## Lapisan Aplikasi

Alur standar untuk setiap modul:

```
Route → FormRequest → Controller → Action → Service
                          │            │
                          └→ Query ────┘
```

Aturan yang berlaku:

- Controller tidak memanggil `DB::` dan tidak memanggil `$request->validate()`.
- FormRequest menangani validasi dan otorisasi objek. Objek yang tidak boleh
  diakses tetap menghasilkan `404` agar keberadaannya tidak bocor.
- Action menangani satu write use case, membuka `DB::transaction`, dan mengunci
  baris inventori dengan `lockForUpdate()` sebelum mengubah stok.
- `product_warehouse.stock` adalah stok operasional; `products.stock` adalah
  agregat dan wajib diperbarui pada transaksi yang sama.
- Query hanya membaca: filter, pagination, dan array presentasi.
- Service dipakai bila logika dipakai lebih dari satu Action; tidak boleh
  mengetahui HTTP atau Inertia.
- Audit log tetap sinkron. Pengiriman WhatsApp/CRM berjalan sebagai job antrian.
- API V1 dan dashboard berbagi Query/Action/Service/FormRequest, bukan
  inheritance controller.

Detail keputusan ada di `docs/adr/0001-service-action-layering.md` dan
`docs/adr/0002-api-v1-decoupling.md`.

## Authorization

- Permission route-level tetap memakai middleware Spatie (`permission:...`).
- Otorisasi objek memakai Policy (`app/Policies/`). Helper controller yang lama
  mendelegasikan ke `Gate::forUser(...)->allows(...)`.
- FormRequest untuk route berobjek memanggil policy di `authorize()` agar
  urutan `404` sebelum `422` tetap sama.
- Super-admin melewati pemeriksaan permission umum, tetapi tetap dievaluasi
  oleh Policy objek.

## Status & Tipe

Nilai status/tipe yang tersimpan memakai backed enum di `app/Enums/`. Cast
Eloquent ditambahkan pada model terkait. Nilai JSON/API tetap berupa string
karena enum di-serialize ke backing value, dan array output memakai `->value`.

## Service Layer

| Service | Fungsi |
|---------|--------|
| `CheckoutService` | Checkout POS: pricing, stok, profit, receivable, kitchen ticket |
| `AuditLogService` | Catat perubahan penting dengan before/after snapshot |
| `CashierShiftService` | Lifecycle shift: open, close, force-close, summary |
| `StockMutationService` | Catat semua perubahan stok dengan audit trail |
| `PricingService` | Engine promo: qty break, bundle, buy-x-get-y |
| `LoyaltyService` | Poin, tier, voucher — earn/redeem |
| `TaxService` | Hitung PPN exclusive/inclusive per item |
| `UnitConversionService` | Konversi antar satuan (pcs ↔ box ↔ kg) |
| `BatchService` | Alokasi FEFO batch, expiring alerts |
| `ReorderService` | Produk perlu restock, buat draft PO |
| `PriceListService` | Harga khusus per kelompok pelanggan |
| `StockTransferService` | Lifecycle transfer stok antar gudang |
| `SalesReturnService` | Draft payload, settlement, sisa qty retur |
| `StockOpnameService` | Snapshot stok sistem, alasan adjustment, penerapan selisih |
| `DineSessionService` | Buka, pindah, gabung, tutup sesi dine-in |
| `DineBillSettlementService` | Settlement bill: diskon, tax, tender, transaksi |
| `KitchenTicketService` | Routing item ke station, transisi status tiket |
| `ThermalPrintService` | Generate teks receipt ESC/POS |
| `CrmAutomationService` | Campaign, reminder, automation |
| `CustomerSegmentationService` | Auto/manual segmentasi pelanggan |
| `PurchaseOrderService` | Lifecycle PO: draft, place, cancel |
| `GoodsReceivingService` | Terima barang, update stok, buat payable |
| `SupplierReturnService` | Retur ke supplier, koreksi stok + payable |
| `ReceivableService` | Aging, statement, collection stats |
| `PayableAgingService` | Aging hutang supplier |
| `PaymentGatewayManager` | Dispatch ke Midtrans/Xendit |
| `TransactionTenderService` | Split payment: validasi tender, simpan `transaction_tenders` |
| `OutletAccessService` | Akses outlet/warehouse user; `canSellAtWarehouse`, `legacySingleOutletBypass` |
| `DineOrderService` / `DineStaffOrderService` | Order dine-in dari QR pelanggan vs input staff |
| `DineBillService` | Penggabungan/pemisahan bill dine-in |
| `ModifierService` | Modifikasi produk per cart line + snapshot biaya |
| `GitHubRepositoryService` | Data repo GitHub untuk halaman roadmap publik |
| `WhatsAppService` | HTTP wrapper (facade `Http`, bukan cURL) ke Node.js whatsapp-web.js service |

## Pola Integrasi Modul

- **Transaction** adalah pusat: details, profits, receivable, sales returns, campaign logs, discount approvals
- **Product** adalah pusat inventory: stock opname, stock mutation, batch, composite, pricing rules, price list items, units
- **Menu modifiers** — reusable `modifier_groups`/`modifiers` attached per product through `product_modifier_groups`, with `product_modifier_overrides` for per-product pricing. Cart lines, transaction details, and dine-in items snapshot their selections so receipts stay stable. `products.track_stock` disables inventory gating for non-stocked F&B items.
- **Warehouse** adalah dimensi baru: hampir semua tabel stok & transaksi punya `warehouse_id`
- **Audit Log** lintas modul: setiap perubahan penting dicatat via `AuditLogService`

Dine-in separates inventory timing from revenue timing. `DineOrderService::accept()` locks the order, ensures an open `DineSession`, assigns a `DineBill`, snapshots `unit_cost`/`tax_type`/`tax_rate`, deducts stock, and writes `dine_order_item_batch_allocations`. It creates no `Transaction`. `DineBillSettlementService::settle()` locks the bill and its active items, applies voucher/points/manual discounts, computes tax from item snapshots with `TaxService`, resolves tenders and gateways with the POS services, writes one `Transaction`, and marks the bill settled. Discount approval is the only branch that leaves a bill in `pending_approval`.

Kitchen operations are a projection over dine-in and POS sales. `KitchenTicketService` routes each sold item through a product override or category mapping, creates one `KitchenTicket` per source round per station, and snapshots only display data on `KitchenTicketItem`. Ticket state is independent of payment and settlement: dine-in accept, staff rounds, and takeaway/delivery checkout create tickets, while voiding a bill item cancels the matching ticket item. The KDS polls `/dashboard/kitchen/board` every 5 seconds; there are no broadcasting, queue, or transaction status columns involved.

## Alur Data Multi-Warehouse

```
Cashier buka shift → pilih warehouse
    ↓
POS cek stok di product_warehouse (product_id + warehouse_id)
    ↓
Checkout → decrement stok di product_warehouse
         → transaction.warehouse_id = shift.warehouse_id
    ↓
PO → warehouse_id
GR → inherit warehouse dari PO, increment stok di pivot
Stock Transfer → source → send → receive → destination
Stock Opname → pilih warehouse, baca stok dari pivot
```

## WhatsApp Gateway Architecture

```
┌─────────────────────────┐     HTTP      ┌──────────────────────┐
│  Laravel App            │  ──────────→  │  whatsapp-service    │
│                         │  ←──────────  │  (Node.js :3001)     │
│  WhatsAppService.php    │               │                      │
│  CrmAutomationService   │               │  whatsapp-web.js     │
│  SettingController      │               │  Puppeteer/Chrome    │
└─────────────────────────┘               └──────────┬───────────┘
                                                     │
                                              WhatsApp Web
```

- `whatsapp-service/` adalah Node.js Express server yang menjalankan `whatsapp-web.js`
- Laravel komunikasi via HTTP ke service tersebut
- Session WhatsApp disimpan di `whatsapp-service/session/` (persistent)
- Butuh Node.js + Chrome di server (Puppeteer internal)

## Pola Dokumentasi Fitur

Setiap dokumen fitur di `docs/features/` mencakup:

- tujuan modul
- fitur yang tersedia
- halaman dan route
- permission yang dibutuhkan
- alur user
- integrasi data
- catatan teknis/batasan
