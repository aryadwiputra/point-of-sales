# Master data offline lebih luas

Status: resolved

Dibuat: 2026-12-20

Sumber: `.scratch/v3.3-directions/spec.md` — Fase B.

## Latar belakang

Store `products/customers/pricing` sudah ada di offlineDb. Master data kasir lain
(kategori, region, member, supplier) belum di-cache, sehingga sebagian alur offline
tergantung koneksi.

## Pekerjaan

1. Cache offline: kategori, region (provinsi/kab/kec/desa), member, supplier — store
   `_categories`, `_regions`, `_members`, `_suppliers` dengan TTL + invalidasi saat online.
2. Tambah ke cart offline dari cache; harga mengikuti price list offline.
3. Pastikan split payment offline (v3.2.0) tetap jalan dengan master data baru.

## Test

Tambah keranjang offline dengan produk dari cache; region tersedia di form customer offline.

## Kriteria selesai

Seluruh alur kasir harian berjalan penuh offline; suite penuh hijau.

## Comments

## Resolution (2026-12-21)

Selesai — Fase B implementasi penuh:

- **Cache master data**: `offlineDb` v4 — store `_categories`/`_members`/`_suppliers`
  (keyPath id), `_regions` (keyPath code, `{ code, name, level, parent_code }`), `_meta`
  (freshness TTL 24h), `_offline_cart`. Helper: `cacheMasterData`/`getMasterData`/
  `isMasterDataCached`/`refreshMasterData`, `cacheRegions`/`isRegionsCached`/
  `getCachedRegions(level, parentCode)`.
- **Sumber data**: `TransactionIndexQuery::offlineMasterData()` (members = customers
  loyalty, suppliers) dilampirkan ke props POS; regions 84rb baris via endpoint
  `regions.all` (fetch sekali, bukan payload per load); `regions.provinces` fallback.
- **POS seeding**: `Index.tsx` seed cache saat online + TTL; `useOfflineCartFlow`
  (cart lokal offline: add/merge/qty/remove + persistensi IndexedDB); `usePosCart`
  di-gate saat offline; `usePosPricing` mode offline (harga lokal, tanpa promo engine);
  checkout offline memakai cart lokal + `onOfflineCartQueued` mengosongkan cart.
- **Region cascade**: `AddCustomerModal` provinsi→kab→kec→desa dari cache offline
  (fallback server), opsional.
- **Test**: `useOfflineCartFlow.test.tsx` (6) + backoff/panel tetap; suite vitest
  124 passed; php artisan test 14 passed (6049 assertions); lint/typecheck/build bersih.
- **QA browser**: cart offline (add → merge qty 2 → checkout Rp 16.000 → queue
  pending + cart dikosongkan + panel antrean); cascade region offline (ACEH →
  KABUPATEN BANDUNG dst) terverifikasi.
