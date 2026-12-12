# Rencana Migrasi Domain 1 — Master Data ke UI Modern

**Status:** Direncanakan 2026-12-12 (Paket 7, domain pertama). Menunggu persetujuan urutan.
**Acuan:** `.scratch/modern-theme/issues/01-inventaris-migrasi.md`, ADR 0004, `docs/features/appearance-theme.md`.

## Tujuan dan batas

Memigrasikan domain master data (kategori, pelanggan, supplier, pricing rules, modifier, akses) ke komponen Modern khusus, mengikuti pola pilot: halaman klasik tetap hidup sebagai fallback, backend/route/permission tidak berubah, dan tema klasik tetap default.

## Scope

| Halaman | Route | Ukuran klasik |
| --- | --- | --- |
| Categories Index | `categories.index` | 315 baris |
| Categories Create | `categories.create` | bagian dari form |
| Categories Edit | `categories.edit` | bagian dari form |
| Customers Index | `customers.index` | 389 baris |
| Customers Create | `customers.create` | bagian dari form |
| Customers Edit | `customers.edit` | bagian dari form |
| Customers Show | `customers.show` | 446 baris |
| Suppliers Index | `suppliers.index` | 208 baris (CRUD inline/modal) |
| PricingRules Index | `pricing-rules.index` | list |
| PricingRules Create | `pricing-rules.create` | `Form.tsx` + 5 section |
| PricingRules Edit | `pricing-rules.edit` | `Form.tsx` + 5 section |
| Modifiers Index | `modifiers.index` | 460 baris |
| Access | `access.index` | 109 baris (kartu pintasan) |

Di luar scope: Settings/Appearance (sudah modern), Products (sudah modern), POS, publik, auth, setup, print.

## Pola transformasi (dari pilot Products)

1. Salin halaman klasik → `Themes/Modern/Pages/<Domain>/<Page>.tsx`.
2. Ganti import: `@/Layouts/DashboardLayout` → `@/Themes/Modern/Layouts/DashboardLayout`; `@/Components/UI/X` → `@/Themes/Modern/Components/UI/X` bila primitif tersedia; sisanya tetap bersama (`@/Components/Barcode`, `@/Utils`, `@/Types`, `@/Services/http`).
3. `.layout = (page) => <DashboardLayout children={page} />` memakai layout modern.
4. Tambah entri registry `config/appearance.php`.
5. Primitive yang belum ada → buat di `Themes/Modern/Components/UI` (lihat gap di bawah).
6. Bagian bersama yang tidak dimodifikasi (mis. section PricingRules, `ProductForm`) dibungkus `modern-legacy` mengikuti pola `ProductEditor`.

## Gap primitive Modern (dibuat di langkah 1)

| Primitive | Dipakai oleh | Catatan |
| --- | --- | --- |
| `Select` (Listbox) | PricingRules, Modifiers | kontrak sama dengan klasik: value/label/disabled dari children |
| `Textarea` | Categories, Customers, PricingRules | |
| `SearchInput` | Categories, Customers, Suppliers | pola search+submit mengikuti pilot Products (form + Input + Button), tanpa komponen baru bila cukup |
| `EmptyState` | Categories, Customers, Suppliers, Modifiers | token modern |
| `ConfirmDialog` | hampir semua | gunakan `DialogShell` yang ada |
| `Modal`/`Drawer` | Modifiers (Modal) | gunakan `DialogShell` |
| `FieldError` | PricingRules sections | sudah dicakup `Field.error` modern |
| `DateTimeInput` | PricingRules Form | cek `DateInput` klasik; buat versi modern bila perlu |

## Langkah

1. **Gap primitives** — buat Select, Textarea, EmptyState, ConfirmDialog (via DialogShell), DateTimeInput modern di `Themes/Modern/Components/UI`; tes minimal per primitif (pola `Pagination.test.tsx`).
2. **Categories** — Index/Create/Edit modern + registry; verifikasikan kedua tema di browser.
3. **Customers** — Index/Create/Edit/Show modern + registry.
4. **Suppliers** — Index modern + registry (CRUD inline dipetakan ke DialogShell).
5. **PricingRules** — Index + Create/Edit modern; section bersama (`Components/PricingRules/*`) dibungkus `modern-legacy` atau dimigrasi bertahap; registry.
6. **Modifiers** — Index modern + registry (dialog group/modal dipetakan ke DialogShell).
7. **Access** — Index modern + registry (kartu pintasan → Card modern).
8. **Regresi & cleanup** — jalankan checks penuh; perbarui ADR 0004, `docs/features/appearance-theme.md`, tiket 01 (status domain 1 selesai); hapus `legacy.css` hanya bila domain ini menutup semua kasus (tunda; evaluasi di domain akhir).

## Kriteria selesai per halaman

- Berfungsi di tema modern dan klasik (fallback registry).
- QA browser: desktop + mobile, light/dark/system, id/en, keyboard; tidak ada regresi klasik.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` lulus.
- Entri registry + tes resolver (`AppearancePreferenceTest`) diperluas per domain.

## Risiko

- **PricingRules sections bersama** — 5 section (`Components/PricingRules/*`, 617 baris) dipakai Create+Edit; membungkus `modern-legacy` adalah jalan cepat, memigrasi penuh lebih besar. Keputusan: bungkus `modern-legacy` dulu, migrasi penuh di cleanup domain akhir.
- **Select klasik berbasis Listbox dengan kontrak children** — primitif modern harus mempertahankan kontrak yang sama agar pemanggilan tidak berubah.
- **`legacy.css` menyusut tapi tidak hilang** — domain lain masih memakainya; evaluasi penghapusan di paket akhir.
