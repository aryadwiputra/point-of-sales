<p align="center">
  <img src="brand/dikasir/dikasir-logo-horizontal.svg" alt="Dikasir — Sistem Kasir Open Source untuk UMKM" height="72">
</p>

# Dikasir

Sistem kasir (POS) open source berbasis Laravel + Inertia + React untuk retail **dan F&B**: transaksi, dine-in dengan QR menu, kitchen display, inventory multi-gudang, purchasing, finance, CRM, loyalty, dan observability operasional — lengkap dengan multi-outlet, PPN, offline mode, dan REST API v1.

> 200+ GitHub stars • Open-source • GNU AGPL-3.0 License

**Stack:** Laravel 13 · Inertia.js 3 · React 19 · Tailwind CSS · MySQL · PWA

---

## Cuplikan Layar

| POS Checkout | Dashboard | Stock Opname |
|:---:|:---:|:---:|
| ![POS](public/screenshots/02-pos-checkout.png) | ![Dashboard](public/screenshots/01-dashboard.png) | ![Stock Opname](public/screenshots/06-stock-opnames.png) |
| **Sales Report** | **Receivables** | **Multi-Warehouse** |
| ![Sales Report](public/screenshots/15-sales-report.png) | ![Receivables](public/screenshots/12-receivables.png) | ![Warehouses](public/screenshots/07-warehouses.png) |

📸 **[Lihat galeri lengkap (33 screenshot)](docs/screenshots.md)**

---

## Fitur Utama

### POS & Transaksi
- Pencarian produk via barcode / keyword, scan barcode lewat kamera (PWA)
- Cart multi-item, hold/resume, dan pengiriman cart POS ke bill dine-in yang sudah terbuka
- Checkout multi-metode: tunai, transfer bank, QRIS, Midtrans, Xendit, split payment, pay later
- **Menu modifiers** — grup opsi (ukuran, suhu, level gula, pilihan susu, topping) dengan harga tambahan dan override per produk
- Multi-satuan (pcs, box, liter, karton) dengan konversi stok otomatis
- Multi-price list per segmen pelanggan
- Promo engine: diskon, qty break, bundle, buy-x-get-y, diskon dengan approval workflow
- PPN 11% (exclusive/inclusive)
- Sales return (tukar/retur) dengan pengembalian stok dan store credit
- **Cashier shift** — buka/tutup shift, cash movement, rekap selisih kas per outlet
- Thermal printer ESC/POS (WebUSB, Chromium) dengan fallback `window.print()`
- **Offline mode** — transaksi di-queue di IndexedDB dan disinkronkan saat online, idempoten via `client_uuid`

### F&B: Dine-in & Kitchen
- **QR menu per meja** — pelanggan memesan sendiri dari meja (bayar di kasir)
- **Sesi & bill dine-in** — beberapa ronde pesanan menumpuk ke satu bill, bisa digabung dengan cart kasir
- **Kitchen Display System (KDS)** — stasiun dapur (Bar, Hot Kitchen, Pastry) per outlet, routing kategori/produk, tiket live, tandai siap, void otomatis saat ronde dibatalkan
- Denah meja per area (indoor, teras, bar) dengan kapasitas dan posisi
- Resipi produk komposit dan pelacakan batch/kedaluwarsa bahan

### Inventory & Multi-Warehouse
- Manajemen produk, kategori, barcode, dan foto
- Stok operasional per gudang/cabang dengan agregat global yang selalu sinkron
- Transfer stok antar gudang (draft → send → receive)
- Stock opname per gudang + riwayat stock mutation
- Batch/expiry tracking (FEFO)
- Composite products / kits
- Reorder point, auto-PO suggestion, dan notifikasi stok rendah

### Multi-Outlet
- Outlet penjualan dengan gudang cabang masing-masing, plus gudang pusat non-penjualan
- Outlet switcher; pengaturan per outlet (profil toko, printer, payment, bank, WhatsApp, target)
- Akses user dibatasi per outlet, dengan satu outlet default saat login
- Selector outlet terkunci selama shift kasir aktif

### Purchasing
- Purchase Order (draft → ordered → partial → completed → cancelled)
- Goods Receiving dengan input batch
- Supplier Returns
- Payables (hutang supplier) dengan aging dan pembayaran bertahap

### Finance
- Receivables (piutang pelanggan) dengan partial payment, aging, dan collection notes
- PPN/PPh tax management
- **Customer portal** — pelanggan membuka invoice dan membayar piutang via link publik bertoken

### CRM & Loyalty
- Customer management + wilayah Indonesia
- Member tiers (regular, silver, gold, platinum) dan poin loyalty (earn/redeem)
- Voucher pelanggan
- Customer segments (manual & otomatis) dan campaign automation (reminder, promo broadcast)
- **WhatsApp Gateway** — kirim pesan otomatis via `whatsapp-service/` (whatsapp-web.js, QR scan, session persistent)

### Reports & Dokumen
- Laporan penjualan, profit/margin, dan advanced insights (per jam, performa kasir, repeat customer)
- PDF invoice, struk 80mm/58mm, shipping label, receivable/payable
- Export Excel (produk, customer, transaksi)

### Admin & Keamanan
- RBAC penuh (users, roles, permissions) dengan role bawaan `manager`, `cashier`, dan `super-admin`
- Audit log dengan snapshot before/after
- Import produk & customer dari Excel
- Sanctum API token dengan ability = permission Spatie
- **Step-up auth** — endpoint sensitif (role, user, payment settings, bank account, price list, outlet) meminta konfirmasi password (`POST /api/v1/auth/confirm-password`)
- **App Versioning** — versi terpusat dari `APP_VERSION`, tampil di sidebar dan POS navbar

### Tampilan, Brand & Situs Publik
- Brand "Dikasir" (Nota Centang) dengan favicon, PWA icon, dan brand guidelines di `brand/dikasir/`
- Dark mode penuh di seluruh dashboard
- Landing page dan 4 halaman publik (fitur, dokumentasi, roadmap, kontribusi) **bilingual ID/EN** dengan toggle tema & bahasa
- SEO per halaman: title, description, canonical, `hreflang`, dan JSON-LD
- Roadmap publik dengan timeline rilis dan commit terakhir dari GitHub

### Integrasi & Developer
- **REST API v1** — modul lengkap, lihat bagian [REST API](#rest-api-openapi)
- **WhatsApp Gateway** (Node.js service terpisah)
- **Payment gateway** — Midtrans, Xendit, QRIS, transfer bank
- Dokumentasi API interaktif (Scramble) di `/docs/api`

---

## Quick Start

```bash
git clone https://github.com/aryadwiputra/point-of-sales.git
cd point-of-sales
cp .env.example .env
composer install && PUPPETEER_SKIP_DOWNLOAD=true npm install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link

# Dev — server, queue, logs, dan Vite
composer run dev

# Setelah server berjalan, buka http://localhost:8000.
# Pada instalasi pertama, aplikasi otomatis mengarahkan ke /setup.

# WhatsApp Gateway (opsional) — untuk kirim WA otomatis
cd whatsapp-service
npm install && npm start
```

Tidak ada akun default. Setelah `migrate --seed`, buka root aplikasi (`http://localhost:8000`); pada instalasi pertama aplikasi otomatis mengarahkan ke `/setup` untuk membuat akun admin dan profil toko.

Ingin langsung mencoba dengan data contoh? Jalankan `php artisan seed:demo --force`. Seeder ini membuat dataset demo Cafeatrya — coffee shop & eatery dengan outlet `TJH` (Tajurhalang), `CBN` (Cibinong), `BGT` (Bogor Tengah), 47 menu F&B, modifier, kitchen station, dine-in, transaksi lintas cabang, purchasing, dan CRM — beserta lima akun siap pakai. Foto menu sudah disertakan di repo sehingga seeding berjalan offline. Rincian: `docs/demo-data.md`.

## Dokumentasi Detail

| Dokumen | Isi |
|---------|-----|
| `docs/getting-started.md` | Setup lengkap |
| `docs/demo-data.md` | Seeder demo lengkap + akun demo |
| `docs/configuration.md` | Konfigurasi environment, payment, pajak, printer, WhatsApp |
| `docs/architecture-overview.md` | Arsitektur, middleware, service layer, Node service |
| `docs/feature-index.md` | Indeks semua modul (48 modul) |
| `docs/features/` | Detail per modul: POS, dine-in, kitchen, modifier, inventory, purchasing, finance, CRM, API |

## REST API (OpenAPI)

Dikasir menyediakan REST API v1 untuk integrasi mobile app / pihak ketiga. Dokumentasi interaktif otomatis (Scramble) tersedia di:

- **UI docs:** `/docs/api` — coba endpoint langsung dari browser (Try It)
- **OpenAPI spec:** `/docs/api.json` — untuk generate client (Postman, OpenAPI Generator, Swagger Codegen)

Semua endpoint (kecuali `auth/login`, `auth/register`, webhooks) memerlukan **Bearer token**:

```bash
# 1. Login → dapat token (ability mengikuti permission user)
curl -X POST https://dikasir.web.id/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}'
# → {"token": "1|abc123...", "user": {...}}

# 2. Panggil API dengan token
curl https://dikasir.web.id/api/v1/products \
  -H "Authorization: Bearer 1|abc123..."
```

Token membawa ability yang sama dengan permission Spatie (`products-access`, `pos-access`, `receivables-pay`, dst.). Endpoint sensitif memakai middleware `api_step_up`: kirim password lewat `POST /api/v1/auth/confirm-password` sebelum memanggilnya.

**Modul yang tersedia** (`/api/v1/`):

| Modul | Endpoint | Keterangan |
|-------|----------|------------|
| Auth | `auth/login`, `auth/register`, `auth/me`, `auth/logout`, `auth/confirm-password` | Token-based (Sanctum) |
| Master data | `products`, `customers`, `categories`, `warehouses`, `suppliers` | CRUD + search |
| POS | `pos/shift`, `pos/products`, `pos/cart`, `pos/hold`, `pos/checkout`, `pos/transactions`, `pos/transactions/sync` | Alur kasir lengkap termasuk offline sync |
| Transaksi | `transactions`, `transactions/{invoice}`, `status`, `qr`, `confirm-payment` | Riwayat, status pembayaran, QR |
| Shift kasir | `cashier-shifts`, `cashier-shifts/{id}/close`, `cash-movements`, `report/{type}` | Buka/tutup, kas masuk-keluar, cetak rekap |
| Retur & diskon | `sales-returns`, `discount-approvals` | Retur penjualan dan approval diskon |
| Inventory | `stock-transfers`, `stock-opnames`, `stock-mutations` | Transfer, opname, mutasi stok |
| Purchasing | `purchase-orders`, `goods-receivings`, `supplier-returns` | PO → penerimaan → retur supplier |
| Finance | `receivables` (+`aging`, `customer-statement`), `payables` (+`supplier-statement`) | Piutang & hutang |
| CRM | `members`, `customer-vouchers`, `customer-segments`, `crm-campaigns`, `crm-reminders` | Member, voucher, segmen, kampanye |
| Dine-in | `dine-areas`, `dine-tables` (+`qr`), `dine-orders/{id}/accept`, `reject` | Area, meja, dan pemrosesan pesanan |
| Admin | `users`, `roles`, `permissions`, `audit-logs`, `pricing-rules`, `settings/*` | User, role, audit, harga, pengaturan |
| Reports | `reports/sales`, `reports/profits`, `reports/insights` | Laporan penjualan, profit, insight |

Base URL: `https://dikasir.web.id/api/v1` (dev: `http://localhost:8000/api/v1`)

## Troubleshooting Umum

1. **Permission cache stale setelah seeding** — logout lalu login lagi
2. **Webhook Midtrans/Xendit tidak bekerja** — pastikan `APP_URL` public, bukan `localhost`
3. **Gambar produk tidak tampil** — jalankan `php artisan storage:link`
4. **Route error 500** — jalankan `php artisan migrate` untuk modul baru
5. **Test gagal karena PPN** — pastikan `tax_rate=0` di test Product::create
6. **Vite tidak jalan** — pastikan `composer run dev` berjalan; command tersebut juga menjalankan Vite
7. **WhatsApp QR tidak muncul** — pastikan `whatsapp-service/` sudah jalan (`npm start`)
8. **WhatsApp terputus** — klik "Hubungkan Ulang" di Settings > WhatsApp, scan ulang QR
9. **Demo seed butuh internet?** — tidak; foto menu sudah ada di `database/seeders/assets/menu/`

## Kontribusi

1. Branch dari `development`: `git checkout -b feature/nama-fitur development`
2. Buat PR ke `development`
3. PR ke `main` hanya dari `development` via branching release

Pastikan `php artisan test` lulus sebelum PR.

## Lisensi

GNU Affero General Public License v3.0 (AGPL-3.0)