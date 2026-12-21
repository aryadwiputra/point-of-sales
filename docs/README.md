# Dokumentasi Dikasir

Dokumentasi ini ditujukan untuk developer yang ingin setup, memahami alur modul, dan melakukan maintenance aplikasi.

## Daftar Isi

### Onboarding
- `docs/getting-started.md` — setup dari awal
- `docs/features/setup-wizard.md` — wizard instalasi: gate, 5 langkah, mode single/multi cabang 🆕
- `docs/demo-data.md` — seeder demo lengkap + akun demo
- `docs/configuration.md` — environment, payment, tax, printer

### Arsitektur
- `docs/architecture-overview.md` — stack, middleware, service layer
- `docs/feature-index.md` — indeks semua modul
- `docs/contributing.md` — panduan kontribusi: setup, gerbang kualitas (`composer run qa`), konvensi, QA matrix 🆕
- `docs/features/appearance-theme.md` — tema + mekanisme plugin 🆕

### POS & Transaksi
- `docs/features/pos-transactions.md` — cart, hold/resume, checkout multi-payment
- `docs/features/discount-approval.md` — approval diskon lewat threshold
- `docs/features/modifiers.md` — modifier per menu item + snapshot biaya
- `docs/features/kitchen.md` — KDS: routing tiket ke station, status tiket
- `docs/features/sales-returns.md` — retur penjualan, refund, store credit
- `docs/features/cashier-shifts.md` — buka/tutup shift kasir
- `docs/features/customer-portal.md` — invoice publik, bayar piutang online, portal pelanggan (voucher, poin, riwayat pesanan) 🆕
- `docs/features/dine-in.md` — QR menu, self-order, floor plan 🆕

### Inventory & Warehouse
- `docs/multi-outlet.md` — model outlet vs warehouse + rollout single→multi outlet
- `docs/features/api-integration.md` — REST API V1, webhook, Sanctum abilities
- `docs/features/inventory-stock.md` — produk, stock opname, mutation
- `docs/features/multi-warehouse.md` — multi-gudang, stock transfer 🆕
- `docs/features/unit-conversion.md` — multi-satuan (pcs, box, kg) 🆕

### Purchasing & Finance
- `docs/features/purchasing-chain.md` — PO, goods receiving, supplier return 🆕
- `docs/features/payables-suppliers.md` — hutang supplier
- `docs/features/receivables.md` — piutang pelanggan
- `docs/features/tax-management.md` — PPN, NPWP, NIB 🆕

### Pricing & Loyalty
- `docs/features/promotions-loyalty.md` — pricing rules, vouchers, loyalty, price list 🆕

### CRM
- `docs/features/member-management.md` — member CRUD
- `docs/features/customers-regions.md` — pelanggan + master wilayah (provinsi/kota/kec/desa)
- `docs/features/crm-segments.md` — segments, campaigns, reminders 🆕

### Settings & Admin
- `docs/features/settings-payments.md` — payment gateways, bank accounts, store profile, target
- `docs/features/rbac-users-roles.md` — users, roles, permissions
- `docs/features/audit-logs.md` — audit trail
- `docs/features/appearance-theme.md` — preferensi tampilan & tema modern pilot 🆕
- `docs/features/app-versioning.md` — `APP_VERSION`, sidebar, dan POS header

### Reports & Documents
- `docs/features/reports-documents.md` — sales, profit, insights, PDF

### Tools & Integrations
- `docs/features/import-export.md` — CSV/Excel import & export 🆕
- `docs/features/mobile-pos.md` — PWA, barcode scanner (keyboard wedge) 🆕
- `docs/features/offline-mode.md` — antrean checkout offline + auto-sync 🆕
- `docs/features/whatsapp-gateway.md` — gateway Node.js untuk campaign & reminder 🆕
- `docs/features/thermal-printer.md` — ESC/POS, WebUSB 🆕
- `docs/features/webhooks.md` — webhook event API (transaction.completed, stock.updated) 🆕

### Release & Roadmap
- `CHANGELOG.md` — riwayat rilis aplikasi
- halaman publik `/roadmap` — rilis selesai dan arah pengembangan berikutnya

## Cara Membaca Dokumentasi

1. Jika baru pertama kali: mulai dari `docs/getting-started.md`
2. Jika ingin paham struktur: baca `docs/architecture-overview.md`
3. Jika ingin kerja di modul tertentu: buka `docs/feature-index.md` → masuk ke dokumen fitur terkait
4. Jika ada masalah akses: cek `docs/features/rbac-users-roles.md`

## Catatan

- Dokumentasi mencakup fitur yang sudah ada di repo dan menyebutkan batasan operasionalnya
- Release identity mengikuti Git tag dan `APP_VERSION`
- Setiap dokumen fitur mencakup tujuan, route, permission, alur user
