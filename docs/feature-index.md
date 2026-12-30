# Feature Index

## Onboarding

| Topik | Dokumen |
|-------|---------|
| Setup wizard 5 langkah (gate, mode single/multi cabang) | [setup-wizard.md](features/setup-wizard.md) |
| Setup dari clone sampai login | [getting-started.md](getting-started.md) |
| Seeder demo + akun demo | [demo-data.md](demo-data.md) |

## Arsitektur & Kontribusi

| Topik | Dokumen |
|-------|---------|
| Overview arsitektur & lapisan aplikasi | [architecture-overview.md](architecture-overview.md) |
| Service + Action + Query layering | [ADR 0001](adr/0001-service-action-layering.md) |
| API V1 tidak mewarisi controller dashboard | [ADR 0002](adr/0002-api-v1-decoupling.md) |
| Struktur controller & FormRequest per domain | [ADR 0003](adr/0003-controller-request-structure.md) |
| Struktur frontend: UI primitives, tema, page layout | [ADR 0004](adr/0004-frontend-ui-structure.md) |
| Konfigurasi environment | [configuration.md](configuration.md) |
| Manual QA checklist | [testing-manual.md](testing-manual.md) |

## POS & Transaksi

| Modul | File | Status |
|-------|------|--------|
| POS / Checkout | `docs/features/pos-transactions.md` | ✅ |
| Cashier Shifts (buka/tutup, cash movement, laporan X/Z) | `docs/features/cashier-shifts.md` | ✅ |
| Multi-Outlet (model outlet/warehouse + rollout) | `docs/multi-outlet.md` | ✅ |
| API Integrasi (V1 + webhook + ability) | `docs/features/api-integration.md` | ✅ |
| Webhook Event API (event transaksi & stok) | `docs/features/webhooks.md` | ✅ |
| Dine-in Sessions & Bills | [dine-in.md](features/dine-in.md) | ✅ |
| Kitchen Operations (KDS) | [kitchen.md](features/kitchen.md) | ✅ |
| Sales Return | `docs/features/sales-returns.md` | ✅ |
| Customer Portal (self-service) | `docs/features/customer-portal.md` | ✅ |
| Customers & Region Master Data | [customers-regions.md](features/customers-regions.md) | ✅ (data wilayah ter-seed oleh `DatabaseSeeder`) |
| Offline Mode | `docs/features/offline-mode.md` | ✅ (cart lokal penuh + cache master data + region cascade) |

## Inventory & Warehouse

| Modul | File | Status |
|-------|------|--------|
| Produk & Kategori | `docs/features/inventory-stock.md` | ✅ |
| Stock Opname | `docs/features/inventory-stock.md` | ✅ |
| Stock Mutation | `docs/features/inventory-stock.md` | ✅ |
| Multi-Warehouse & Stock Transfer | `docs/features/multi-warehouse.md` | ✅ |
| Batch / Expiry Tracking | `docs/features/inventory-stock.md` | ✅ |
| Composite Products (Kits) | `docs/features/inventory-stock.md` | ✅ |
| Menu Modifiers | `docs/features/modifiers.md` | ✅ |
| Reorder Point | `docs/features/inventory-stock.md` | ✅ |
| Unit Conversion (Multi-Satuan) | `docs/features/unit-conversion.md` | ✅ |

## Purchasing & Finance

| Modul | File | Status |
|-------|------|--------|
| Purchase Orders | `docs/features/purchasing-chain.md` | ✅ |
| Goods Receiving | `docs/features/purchasing-chain.md` | ✅ |
| Supplier Returns | `docs/features/purchasing-chain.md` | ✅ |
| Supplier | `docs/features/payables-suppliers.md` | ✅ |
| Payables (Hutang) | `docs/features/payables-suppliers.md` | ✅ |
| Receivables (Piutang) | `docs/features/receivables.md` | ✅ |

## Pricing & Promo

| Modul | File | Status |
|-------|------|--------|
| Pricing Rules | `docs/features/promotions-loyalty.md` | ✅ |
| Customer Vouchers | `docs/features/promotions-loyalty.md` | ✅ |
| Loyalty (tiers, points) | `docs/features/promotions-loyalty.md` | ✅ |
| Multi-Price List | `docs/features/promotions-loyalty.md` | ✅ |
| Discount Approval | `docs/features/discount-approval.md` | ✅ |

## CRM

| Modul | File | Status |
|-------|------|--------|
| Member Management | `docs/features/member-management.md` | ✅ |
| Customer Segments | `docs/features/crm-segments.md` | ✅ |
| Campaigns & Reminders | `docs/features/crm-segments.md` | ✅ |

## Settings & Admin

| Modul | File | Status |
|-------|------|--------|
| Payment Gateways | `docs/features/settings-payments.md` | ✅ |
| Bank Accounts | `docs/features/settings-payments.md` | ✅ |
| Store Profile | `docs/features/settings-payments.md` | ✅ |
| Sales Target | `docs/features/settings-payments.md` | ✅ |
| Tax Settings (PPN, NPWP, NIB) | `docs/features/tax-management.md` | ✅ |
| Printer Settings | `docs/features/thermal-printer.md` | ✅ |
| Users & Roles | `docs/features/rbac-users-roles.md` | ✅ |
| Permissions | `docs/features/rbac-users-roles.md` | ✅ |
| Audit Logs | `docs/features/audit-logs.md` | ✅ |

## Reports & Documents

| Modul | File | Status |
|-------|------|--------|
| Sales Report | `docs/features/reports-documents.md` | ✅ |
| Profit Report | `docs/features/reports-documents.md` | ✅ |
| Advanced Sales Insights | `docs/features/reports-documents.md` | ✅ |
| PDF Invoice / Receipt / Shipping | `docs/features/reports-documents.md` | ✅ |
| PDF Receivable / Payable | `docs/features/reports-documents.md` | ✅ |

## Tools & Integrations

| Modul | File | Status |
|-------|------|--------|
| Import/Export CSV+Excel | `docs/features/import-export.md` | ✅ (termasuk ekspor jurnal akuntansi) |
| Kurir Pengiriman | `docs/features/settings-payments.md` | ✅ (nama kurir + ongkir default; label & webhook ikut membawa kurir) |
| Mobile POS / PWA | `docs/features/mobile-pos.md` | ✅ |
| Thermal Printer | `docs/features/thermal-printer.md` | ✅ (ESC/POS WebUSB + jaringan TCP + auto-print) |
| Offline Mode | `docs/features/offline-mode.md` | ✅ (cart lokal penuh + cache master data + region cascade) |
| **WhatsApp Gateway** | `docs/features/whatsapp-gateway.md` | ✅ |
| Plugin/tema pihak ketiga | `docs/contributing.md` + `plugins/` | ✅ (mekanisme plugin + contoh HelloWorld: endpoint, event, tema) |

## Tampilan

| Modul | File | Status |
|-------|------|--------|
| Appearance / Modern Theme | `docs/features/appearance-theme.md` | ✅ (91 entri terdaftar; domain 1–9 selesai; publik/auth klasik) |

## App Versioning

| Modul | File | Status |
|-------|------|--------|
| Versioning (APP_VERSION) | `docs/features/app-versioning.md` | ✅ |

## Release & Roadmap

- `CHANGELOG.md` — riwayat rilis sampai `v3.3.0` (+ Unreleased: kanal order)
- `/roadmap` — timeline rilis dan arah pengembangan publik
