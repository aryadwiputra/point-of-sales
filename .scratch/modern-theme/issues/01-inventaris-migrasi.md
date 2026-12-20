# Inventaris halaman, alur, dan urutan migrasi

Status: ready-for-human

Dibuat: 2026-12-12 (Paket 6 — evaluasi dan kesiapan rollout)
Sumber: `route:list` (210 URI dashboard), `resources/js/Pages` (123 halaman), `config/appearance.php`, `resources/js/Utils/Menu.tsx`.

## Kondisi saat ini

| Bagian | Jumlah | Keterangan |
| --- | --- | --- |
| Halaman klasik (`Pages/`) | 123 | 90 di antaranya memakai `Layouts/DashboardLayout` |
| Halaman modern terdaftar | 5 | `Dashboard/Index`, `Dashboard/Products/Index|Create|Edit`, `Settings/Appearance` |
| Komponen/primitive modern | 24 tsx + 2 css | `Themes/Modern/` (UI, App, Layouts, Pages, styles) |
| POS | 1 halaman + POSLayout | `Dashboard/Transactions/Index` memakai `POSLayout`; sudah menerima token tema |
| Rute dashboard | 210 URI | 43 slug domain |

`Layouts/DashboardLayout` memilih shell klasik/modern per preferensi akun (ADR 0004, follow-up "account-wide appearance"), jadi halaman yang belum dimigrasi sudah tampil dalam shell modern melalui lapisan kompatibilitas `legacy.css`. Registry `modern_pages` hanya untuk implementasi halaman khusus.

## Inventaris per kelompok (sesuai rencana)

Legend: ✅ = halaman khusus modern sudah ada; 🟡 = shell modern aktif via `DashboardLayout` (komponen bersama + `legacy.css`); ⬜ = belum disentuh tema (butuh keputusan).

1. **Dashboard dan master data**
   - Dashboard ✅ (`Dashboard/Index`)
   - Produk ✅ (index/create/edit) — kategori 🟡, pelanggan 🟡, supplier 🟡, user/role/permission 🟡, region 🟡, modifiers 🟡, access 🟡
2. **Operasi outlet dan stok**
   - Stock opname 🟡, mutasi stok 🟡, transfer stok 🟡, satuan 🟡 (settings), gudang 🟡 (settings), outlet 🟡 (settings + switcher), import 🟡
3. **Pembelian dan keuangan**
   - Purchase order 🟡, penerimaan barang 🟡, retur supplier 🟡, hutang supplier 🟡, piutang 🟡, aging 🟡, approval diskon 🟡
4. **Promo dan CRM**
   - Pricing rules 🟡, member 🟡, voucher 🟡, segment 🟡, campaign + log 🟡, reminder 🟡, loyalty 🟡 (settings), target 🟡 (settings), price list 🟡 (settings)
5. **Operasi F&B**
   - Area/meja/pesanan dine-in 🟡, sesi & bill 🟡, kitchen board + station 🟡, modifiers 🟡
6. **POS dan dokumen**
   - POS/transactions ⬜ (POSLayout, token tema aktif; migrasi penuh = paket tersendiri), riwayat ⬜, print ⬜, retur penjualan 🟡, PDF/thermal documents ⬜ (format cetak dipertahankan)
7. **Administrasi dan laporan**
   - Settings (payment, store profile, bank accounts, WhatsApp, printer) 🟡, audit log 🟡, shift kasir 🟡, laporan sales/profit/insights 🟡, export 🟡
8. **Publik dan onboarding**
   - Login/register, setup, welcome, halaman publik, portal pelanggan, profil — ⬜ tetap klasik sampai diputuskan eksplisit (keputusan rencana; tidak ada perubahan otomatis)

## Urutan migrasi yang diusulkan (Paket 7)

Setiap domain = satu tiket migrasi dengan alur lengkap (list → detail → create/edit → aksi → error → state kosong). Kriteria selesai per domain:

1. Semua alur domain berfungsi di kedua tema (klassik & modern) dengan route, permission, dan validasi yang sama.
2. QA browser: desktop/tablet/mobile, light/dark/system, ID/EN, keyboard, permission terbatas.
3. Regresi klasik tidak muncul; komponen yang berubah dari `legacy.css` diverifikasi state-nya (bukan hanya gaya).
4. Tes perilaku untuk jalur berisiko (stok, pembayaran, offline) ditulis/diperbarui.

Urutan berdasarkan risiko dan frekuensi pemakaian:

| # | Domain | Dependensi | Catatan |
| --- | --- | --- | --- |
| 1 | Master data (kategori, pelanggan, supplier) | — | Frekuensi tinggi, risiko rendah; validasi pola migrasi domain |
| 2 | Stok (opname, mutasi, transfer, satuan, gudang) | #1 | Banyak `lockForUpdate` + transaksi; uji concurrency |
| 3 | Purchasing (PO, penerimaan, retur supplier) | #2 | Alur dokumen berantai |
| 4 | Keuangan (hutang, piutang, aging, approval diskon) | #3 | Angka & status; cek format locale |
| 5 | CRM & harga (member, voucher, segment, campaign, reminder, pricing, loyalty, target, price list) | #1 | Form panjang; cek unsaved-changes |
| 6 | F&B (dine-in areas/tables/orders/sessions/bills, kitchen, modifiers) | #5 | Floor map SVG = exception khusus |
| 7 | Administrasi & laporan (settings, audit, shift, reports, export) | #1–#6 | Report chart.js; export PDF |
| 8 | POS + dokumen (transactions, history, print, retur, PDF/thermal) | semua | **Paket tersendiri** per rencana: shift, cart, pricing, modifier, offline sync, pembayaran, cetak, touch target |

## Keputusan yang masih dibutuhkan dari pengguna

- [ ] persetujuan visual pilot (bandingan baseline vs pilot)
- [ ] persetujuan urutan migrasi di atas
- [ ] keputusan eksplisit: halaman publik/auth/setup/portal tetap klasik? (usulan: ya, sampai ada kebutuhan)
- [ ] keputusan default tema (usulan: tetap klasik sampai seluruh domain selesai)

## Comments
### 2026-12-12 — rencana Domain 1 tersedia

Rencana migrasi domain 1 (master data: Categories, Customers, Suppliers, PricingRules, Modifiers, Access) ditulis di `docs/superpowers/plans/2026-12-12-domain-1-master-data-modern.md` — menunggu persetujuan urutan dan dua keputusan (PricingRules sections: bungkus `modern-legacy` dulu vs migrasi penuh; Select/EmptyState modern dibuat baru vs pakai klasik).

### 2026-12-12 — Domain 1 selesai

Domain 1 (master data) terimplementasi dan terverifikasi: Categories (Index/Create/Edit), Customers (Index/Create/Edit/Show), Suppliers (Index), PricingRules (Index/Create/Edit — form bersama via `PricingRuleEditor` + `modern-legacy`), Modifiers (Index), Access (Index). Registry `config/appearance.php` + 14 tes resolver (`AppearancePreferenceTest`) lulus; QA browser kedua tema tanpa error. Kontroler domain kini resolves via `Appearance::page()`. `Form.tsx` PricingRules dipindah ke `Components/PricingRules/PricingRuleForm.tsx` (pola ProductForm).

### 2026-12-12 — Domain 2 selesai

Domain 2 (stok) terimplementasi: StockOpnames (Index/Create/Show), StockTransfers (Index/Create/Show), StockMutations (Index), GoodsReceivings (Index/Create/Show). Primitive Modern baru: `DateInput` (popover kalender + time, token modern). `DialogShell` sudah punya `2xl` dari domain 1. Registry + resolver test diperluas (330 assertions). QA browser kedua tema tanpa error. Kontroler domain resolve via `Appearance::page()`.

### 2026-12-12 — Domain 3 selesai

Domain 3 (purchasing) terimplementasi: PurchaseOrders (Index/Create/Show), SupplierReturns (Index/Create/Show), Payables (Index/Show). Registry + resolver test diperluas (378 assertions). QA browser kedua tema tanpa error. Kontroler domain resolve via `Appearance::page()`. Primitive Modern `Card` mendapat dukungan `ref` (forwardRef) untuk print area.

### 2026-12-12 — Domain 4 selesai

Domain 4 (keuangan) terimplementasi: Receivables (Index dengan tab list/aging + Show), Aging (Index), DiscountApprovals. Registry + resolver test diperluas (426 assertions). QA browser kedua tema tanpa error. Kontroler domain resolve via `Appearance::page()`.

### 2026-12-12 — Domain 5 selesai

Domain 5 (CRM) terimplementasi: CrmCampaigns (Index/Create/Edit/Show + Form bersama), CrmReminders (Index), CustomerSegments (Index/Create/Edit/Show + Form bersama), CustomerVouchers (Index/Create/Edit + Form bersama). Registry + resolver test diperluas (490 assertions). QA browser 7 route tanpa error. Primitive baru: SearchInput (modern), DateTimeInput (wrapper modern DateInput). Kontroler domain resolve via `Appearance::page()`.

### 2026-12-12 — Domain 6 selesai

Domain 6 (F&B: DineIn + Kitchen) terimplementasi: Areas/Tables/Orders (DineIn) + Kitchen Index/Stations kini punya halaman Modern khusus. Komponen bersama DineIn (FloorMap, TableFormModal, TableFilters, OpenTableModal, BillDrawer) dan Kitchen (StationTabs, TicketCard) dibungkus `modern-legacy` (komposisi berat, presisi warna) — presisi tinggi untuk shell/list/empty/dialog. Primitive baru: PromptDialog; `Field` + `required`; `DialogShell` sudah support footer. Kontroler domain resolve via `Appearance::page()`; registry bertambah 5 entri. QA browser 5 route tanpa error.

### 2026-12-12 — Domain 7 selesai

Domain 7 (users/roles/permissions) terimplementasi: Users (Index/Create/Edit) + Roles (Index) + Permissions (Index) kini punya halaman Modern khusus. Form Users Create/Edit digabung jadi komponen bersama `UserEditor` (pola PricingRuleEditor). Primitive baru: `Label`, `Fieldset` (modern). Kontroler Admin (User/Role/Permission) resolve via `Appearance::page()`; registry bertambah 5 entri. QA browser 4 route tanpa error.

### 2026-12-12 — Domain 8 selesai

Domain 8 (reports) terimplementasi: Sales, Profit, Insights kini punya halaman Modern khusus. SummaryCard + Combobox modern baru; Insights (11 komponen bersama chart/tables) dibungkus `modern-legacy`. Kontroler Reports resolve via `Appearance::page()`; registry bertambah 3 entri. QA browser 3 route tanpa error.

### 2026-12-12 — POS selesai

POS (paket tersendiri) terverifikasi. POSLayout sudah menukar ke modern `POSHeader` + shell `modern-theme modern-legacy` untuk user modern; `modern.css` punya seksi POS khusus (workspace, product grid, summary, checkout, mobile tabs). Index + History sudah modern melalui layout tersebut. Gap yang diperbaiki: halaman Print (invoice) sebelumnya bare `min-h-screen` tanpa layout/theme — kini theme-aware via `normalizeAppearance` + wrapper `modern-theme modern-legacy` + data-m-mode/color/font. QA browser: Index/History/Print semua `.modern-theme`, tanpa error.

### 2026-12-20 — Paket 9 selesai

30 halaman klasik-only terakhir dimigrasi (Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2); detail keputusan & verifikasi di `09-paket-9.md`. Registry `modern_pages` kini 91 entri; tidak ada lagi halaman domain yang klasik-only.
