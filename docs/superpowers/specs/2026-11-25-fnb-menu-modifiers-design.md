# F&B Phase A — Fondasi Menu: Modifier & Catatan Item

- **Tanggal:** 2026-11-25
- **Status:** Disetujui untuk direncanakan (belum diimplementasikan)
- **Sub-project:** A dari dekomposisi F&B (A–F)
- **Terkait:** `docs/features/dine-in.md`, `docs/architecture-overview.md`, `docs/testing-manual.md`

## 1. Latar belakang

Dikasir adalah POS retail (Laravel 13 + Inertia/React 19) dengan multi-warehouse, dine-in QR, dan checkout terpusat di `CheckoutService`. Untuk dipakai di F&B, menu membutuhkan pilihan seperti ukuran, suhu, tingkat gula, topping, dan extra shot; saat ini tidak ada model modifier, varian, maupun catatan item di keranjang/transaksi. Produk juga selalu dianggap bers stok sehingga menu non-stok (mis. kopi racikan) memblokir penjualan saat stok nol.

Phase A menutup gap tersebut tanpa menyentuh siklus meja/bill (B), dapur (C), resep (D), biaya layanan (E), atau analitik (F).

## 2. Tujuan

1. Satu produk = satu SKU; semua pilihan menu dimodelkan sebagai **modifier group + opsi** dengan delta harga.
2. Harga efektif dihitung **selalu di server**; client hanya mengirim ID opsi.
3. Riwayat transaksi menyimpan **snapshot** nama grup, nama opsi, dan delta harga.
4. Produk bisa ditandai **non-stok** tanpa memblokir penjualan.
5. Catatan per item tersedia di POS, transaksi, dine-in, dan struk.
6. Barcode dan gambar menjadi opsional untuk memudahkan input menu.

## 3. Ruang lingkup

### Termasuk

- Library modifier global + override harga per produk.
- Attach grup modifier ke produk beserta urutan tampil.
- Pemilihan modifier di POS web (modal), API POS, batch sync offline, dan QR self-order dine-in.
- Catatan item di cart, `transaction_details`, dan `dine_order_items` (kolom sudah ada untuk dine-in).
- Toggle `track_stock` per produk dan pengecualian stok di seluruh jalur.
- Barcode opsional.
- Snapshot modifier pada struk thermal, web print, dan PDF invoice/receipt.
- CRUD admin modifier, permission, migrasi, pengujian, dokumentasi.

### Tidak termasuk (Phase A)

- Varian produk sebagai SKU terpisah, combo/paket, `linked_product_id`.
- Resep/BOM, konsumsi bahan baku, yield, waste, biaya modifier.
- Kitchen display/station, status per item, open bill, split/merge/move table, okupansi meja.
- Service charge, tips, pembulatan, nomor antrean.
- Perubahan alur `DineOrderService::accept()` yang membuat transaksi sebelum pembayaran (dibahas di Phase B).
- Import Excel untuk produk tanpa barcode. Import tetap mewajibkan barcode agar kunci `updateOrCreate` tidak ambigu; produk tanpa barcode dibuat lewat UI/API.

## 4. Keputusan desain

| Topik | Keputusan |
|---|---|
| Model menu | Modifier-only, tanpa tabel `product_variants` |
| Struktur | Library global + override delta per produk |
| Harga | Delta integer Rupiah; `override ?? global` |
| Penyimpanan | Tabel anak + snapshot, bukan JSON |
| Stok | `products.track_stock` default `true` |
| Merge cart | `product_id + unit_id + line_signature` |
| Diskon promo | Delta modifier tidak ikut diskon persen/qty-break; ikut nilai bundle/buy-get |
| Barcode | Nullable, unique tetap dipertahankan |
| Gambar | Sudah nullable (migrasi 2026-09-27); hanya perlu fallback UI |
| Jumlah opsi | Satu opsi dipilih sekali per baris; "2 extra shot" = opsi terpisah |

## 5. Model data

### 5.1 Tabel baru

#### `modifier_groups`

```php
$table->id();
$table->string('name');
$table->string('selection_type', 20); // single | multiple
$table->unsignedSmallInteger('min_select')->default(0);
$table->unsignedSmallInteger('max_select')->default(1); // 0 = tanpa batas (multiple)
$table->boolean('is_active')->default(true);
$table->unsignedSmallInteger('sort_order')->default(0);
$table->timestamps();
$table->index(['is_active', 'sort_order']);
```

#### `modifiers`

```php
$table->id();
$table->foreignId('modifier_group_id')->constrained('modifier_groups')->cascadeOnDelete();
$table->string('name');
$table->bigInteger('price_delta')->default(0);
$table->boolean('is_default')->default(false);
$table->boolean('is_active')->default(true);
$table->unsignedSmallInteger('sort_order')->default(0);
$table->timestamps();
$table->index(['modifier_group_id', 'is_active', 'sort_order']);
```

#### `product_modifier_groups`

```php
$table->id();
$table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
$table->foreignId('modifier_group_id')->constrained('modifier_groups')->cascadeOnDelete();
$table->unsignedSmallInteger('sort_order')->default(0);
$table->boolean('is_active')->default(true);
$table->timestamps();
$table->unique(['product_id', 'modifier_group_id']);
```

#### `product_modifier_overrides`

```php
$table->id();
$table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
$table->foreignId('modifier_id')->constrained('modifiers')->cascadeOnDelete();
$table->bigInteger('price_delta')->nullable(); // null = pakai delta global
$table->boolean('is_active')->default(true);
$table->timestamps();
$table->unique(['product_id', 'modifier_id']);
```

#### `cart_modifiers`

```php
$table->id();
$table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
$table->foreignId('modifier_id')->nullable()->constrained('modifiers')->nullOnDelete();
$table->foreignId('modifier_group_id')->nullable()->constrained('modifier_groups')->nullOnDelete();
$table->string('group_name');
$table->string('name');
$table->bigInteger('price_delta');
$table->timestamps();
$table->index('cart_id');
```

#### `transaction_detail_modifiers`

```php
$table->id();
$table->foreignId('transaction_detail_id')->constrained('transaction_details')->cascadeOnDelete();
$table->foreignId('modifier_id')->nullable()->constrained('modifiers')->nullOnDelete();
$table->foreignId('modifier_group_id')->nullable()->constrained('modifier_groups')->nullOnDelete();
$table->string('group_name');
$table->string('name');
$table->bigInteger('price_delta');
$table->timestamps();
$table->index('transaction_detail_id');
```

#### `dine_order_item_modifiers`

```php
$table->id();
$table->foreignId('dine_order_item_id')->constrained('dine_order_items')->cascadeOnDelete();
$table->foreignId('modifier_id')->nullable()->constrained('modifiers')->nullOnDelete();
$table->foreignId('modifier_group_id')->nullable()->constrained('modifier_groups')->nullOnDelete();
$table->string('group_name');
$table->string('name');
$table->bigInteger('price_delta');
$table->timestamps();
$table->index('dine_order_item_id');
```

### 5.2 Perubahan tabel existing

| Tabel | Perubahan |
|---|---|
| `products` | `+ track_stock boolean default true`; `barcode` → `nullable()->change()` (unique index tetap) |
| `carts` | `+ note text nullable`; `+ line_signature char(40) nullable` + index |
| `transaction_details` | `+ note text nullable` |
| `dine_order_items` | Tidak berubah (`note` sudah ada) |

### 5.3 Model & relasi

- `ModifierGroup`: `options()` hasMany `Modifier`, `products()` belongsToMany.
- `Modifier`: `group()`, `overrides()`.
- `Product`: `modifierGroups()` belongsToMany dengan pivot `sort_order`, `is_active`; `modifierOverrides()` hasMany; `tracksStock(): bool` mengembalikan `(bool) ($this->track_stock ?? true)`.
- `Cart`: `modifiers()` hasMany `CartModifier`.
- `TransactionDetail`: `modifiers()` hasMany `TransactionDetailModifier`.
- `DineOrderItem`: `modifiers()` hasMany `DineOrderItemModifier`.
- Fillable/casts mengikuti konvensi repo (uang `bigint` + cast `integer`, boolean untuk flag).

## 6. Aturan domain & validasi

### 6.1 Grup dan opsi

1. `selection_type=single` → `max_select=1`; `min_select` 0 atau 1.
2. `selection_type=multiple` → `min_select <= max_select`; `max_select=0` berarti tanpa batas.
3. `min_select >= 1` berarti wajib; validasi di server, bukan hanya UI.
4. Hanya grup yang ter-attach dan aktif untuk produk tersebut yang boleh dipilih.
5. Hanya opsi aktif yang boleh dipilih.
6. Delta efektif = `product_modifier_overrides.price_delta` bila tidak null, selain itu `modifiers.price_delta`.
7. Override dengan `is_active=false` diperlakukan sebagai tidak ada (fallback ke delta global).
8. Default (`is_default`) hanya untuk preselection UI; server tidak menambahkan default secara implisit.
9. Satu opsi muncul paling banyak satu kali per baris.
10. Modifier tidak memiliki stok sendiri di Phase A; ketersediaan manual lewat `is_active`.

### 6.2 `line_signature`

```
line_signature = sha1( implode(',', sort($optionIds)) . '|' . normalize($note) )
normalize($note) = trim + collapse spasi berlebih; case dipertahankan; null → ''
```

Dua baris cart hanya digabung jika `product_id`, `unit_id`, dan `line_signature` sama. Jika tidak ada modifier dan catatan, `line_signature` bernilai `null` dan merge memakai `whereNull`.

### 6.3 Pesan kesalahan (Bahasa Indonesia)

| Kondisi | Pesan |
|---|---|
| Opsi bukan milik produk | `Opsi modifier tidak valid untuk produk ini.` |
| Grup wajib belum dipilih | `Grup "{nama}" wajib dipilih.` |
| Melebihi `max_select` | `Maksimal {n} pilihan untuk grup "{nama}".` |
| Kurang dari `min_select` | `Minimal {n} pilihan untuk grup "{nama}".` |
| Opsi non-aktif | `Opsi "{nama}" sedang tidak tersedia.` |
| Catatan > 255 karakter | Validasi standar Laravel |

## 7. Alur harga

### 7.1 `ModifierService` (baru: `app/Services/ModifierService.php`)

```php
resolve(Product $product, array $optionIds): array
// return ['rows' => [['modifier_id','modifier_group_id','group_name','name','price_delta'], ...],
//         'delta' => int]

catalogForProducts(iterable $products): Collection
// payload modifier_groups + options + delta efektif per produk (hanya grup/opsi aktif)

snapshotToCart(Cart $cart, array $rows): void
```

`resolve()` melempar `ValidationException::withMessages(['modifiers' => ...])`.

### 7.2 Titik tulis

| Lokasi | Perubahan |
|---|---|
| `TransactionController::addToCart` | Terima `modifiers[]` + `note`; resolve; `price = (unitPrice + delta) * qty`; merge by signature |
| `TransactionController::updateCart` | Hitung ulang `price` dari snapshot modifier, bukan hanya `sellPrice * qty` |
| `PosApiController::addToCart` / `updateCart` | Sama seperti web |
| Batch sync offline (`PosApiController`) | Resolve ID opsi dari payload; tolak opsi invalid |
| `DineOrderController::store` | Resolve opsi; harga = `preview.effective_unit_price + delta` |
| `CheckoutService` / `DineOrderService::accept` | Salin snapshot ke detail; tidak menerima harga dari client |

### 7.3 `PricingService::buildPreview`

- Saat membangun item (sekitar baris 174–195), `base_unit_price = basePriceFor(...) + sumDelta`.
- `line_base_total` dan `line_total` otomatis mencakup delta.
- Produk composite memakai `cart.price / qty` yang sudah termasuk delta → jangan tambah lagi.
- `calculateLineCandidate()` tetap menghitung diskon dari harga produk saja → **delta tidak didiskon** oleh standard discount/qty break.
- Bundle dan buy-get memakai `base_unit_price` item → nilai paket mencakup delta.
- Batasan Phase A: qty-break dihitung per baris cart, bukan gabungan antar baris produk yang sama dengan modifier berbeda.

### 7.4 Pajak

`TaxService` memakai `line_total`; karena delta masuk `line_total`, modifier ikut terkena pajak sesuai konfigurasi produk. Tidak ada perubahan `TaxService`.

## 8. Checkout & stok

### 8.1 Snapshot

`CheckoutService::processCartItems()`:

1. Eager load `carts.modifiers`.
2. `transaction_detail_modifiers` dibuat dari snapshot cart.
3. `cart.note` disalin ke `transaction_details.note`.
4. `base_unit_price` = harga preview (termasuk delta); `unit_price` = efektif; `price` = total baris.

`DineOrderService::accept()` menyalin `dine_order_item_modifiers` ke detail dan memakai `dine_order_items.price` yang sudah dihitung server.

### 8.2 `track_stock=false`

Semua gerbang stok wajib menghormati `Product::tracksStock()`:

| Berkas | Perilaku |
|---|---|
| `TransactionController::addToCart` | Lewati cek stok dan cek komponen composite |
| `PosApiController::addToCart` | Lewati cek stok |
| `DineOrderController::store` | Lewati `availableStock()` |
| `CheckoutService::processCartItems` | Lewati validasi, decrement, mutasi, batch FEFO |
| `DineOrderService::accept` | Lewati validasi, decrement, mutasi, batch FEFO |
| `ReorderService` | Kecualikan produk non-stok dari usulan pembelian |
| `HandleInertiaRequests` (notifikasi stok rendah) | Kecualikan produk non-stok |
| `Product::isLowStock()` | Selalu `false` untuk produk non-stok |

HPP tetap dihitung dari `buy_price` agar laporan profit tidak kosong; biaya modifier belum dilacak (Phase D).

### 8.3 Payload produk

Setiap query produk yang dikirim ke POS/QR wajib menyertakan `track_stock` dan katalog modifier. Titik yang perlu diperiksa:

- `TransactionController::index` (select produk untuk grid).
- `PosApiController` (daftar & detail produk).
- `DineMenuController` (menu publik).
- `ProductResource`.
- `ProductsExport` / `ProductsImport` (kolom `lacak_stok`).
- `ProductController` (Apps & Api) untuk validasi dan penyimpanan.

`Product::tracksStock()` memakai fallback `true` sehingga query lama yang belum menyertakan kolom tidak berubah perilaku.

## 9. API & offline

### 9.1 Bentuk payload katalog

```json
{
  "id": 12,
  "title": "Latte",
  "track_stock": false,
  "modifier_groups": [
    {
      "id": 3,
      "name": "Ukuran",
      "selection_type": "single",
      "min_select": 1,
      "max_select": 1,
      "options": [
        { "id": 30, "name": "Regular", "price_delta": 0, "is_default": true },
        { "id": 31, "name": "Large", "price_delta": 5000, "is_default": false }
      ]
    }
  ]
}
```

### 9.2 Request

Web (form) dan API (JSON) memakai nama field yang sama:

```
product_id, unit_id?, qty, modifiers[]?, note?
```

Validasi:

```php
'modifiers' => ['nullable', 'array'],
'modifiers.*' => ['integer', 'exists:modifiers,id'],
'note' => ['nullable', 'string', 'max:255'],
```

`CartResource` menyertakan `modifiers` (snapshot) dan `note`.

### 9.3 Offline

- Naikkan versi skema database IndexedDB di `resources/js/Utils/offlineDb.js`.
- Baris antrean menyimpan `modifiers: int[]` dan `note`.
- Saat flush, server melakukan resolve ulang dan menolak baris dengan opsi tidak valid.
- Jika produk memiliki grup wajib tetapi katalog lokal belum memuatnya, baris diblokir dan UI meminta refresh katalog.
- Idempotensi `client_uuid` dan `sync_fingerprint` tidak berubah; fingerprint dihitung server dari payload final.

## 10. Dine-in

- `DineMenu.jsx` menampilkan modal modifier dengan aturan yang sama seperti POS.
- `POST /dine/{token}/order` menerima `items.*.modifiers` dan menyimpan snapshot.
- Harga dihitung server: `preview.effective_unit_price + delta`, bukan dari client.
- `GET /dine-order/{accessToken}` menampilkan modifier + catatan.
- Halaman admin `Dashboard/DineIn/Orders` menampilkan modifier + catatan per item.
- `DineOrderService::accept()` menyalin snapshot dan menghormati `track_stock`.

## 11. UI/UX POS

### 11.1 ProductGrid

- Produk tanpa grup: satu klik langsung masuk cart (perilaku sekarang).
- Produk dengan grup: badge (`3 opsi`) dan klik membuka `ModifierModal`.
- Barcode menuju produk bermodifier juga membuka modal, tidak auto-add.
- Badge stok dan low-stock disembunyikan untuk `track_stock=false`.
- Gambar kosong memakai fallback inisial/ikon.

### 11.2 ModifierModal (baru)

`resources/js/Components/POS/ModifierModal.jsx`:

- Bottom sheet di layar kecil, modal di desktop.
- Single-select = radio; multiple = checkbox + counter.
- Grup wajib ditandai; opsi `is_default` terpilih otomatis.
- Delta harga tampil per opsi; total harga live di footer.
- Tombol simpan nonaktif sampai `min/max` valid.
- Kolom catatan opsional (maks 255).
- Mode edit menerima pilihan tersimpan dari cart.

### 11.3 CartPanel

- Ringkasan modifier di bawah judul, dipisah ` · `; lebih dari 2 dipotong menjadi `+N lagi`.
- Badge catatan.
- Tombol edit membuka modal dengan pilihan saat ini.
- Harga satuan yang ditampilkan sudah termasuk delta.

### 11.4 Wiring

- `ProductGrid` mengubah signature menjadi `onAddToCart(product, unit, modifiers, note)`.
- `Index.jsx` hanya menambah state modal dan mengirim payload baru; tidak ada refactor besar.
- `updateCart` mengirim ulang `modifiers` + `note` agar delta tidak hilang saat qty berubah.

## 12. Admin & permission

### 12.1 Halaman

- `Dashboard/Modifiers/Index.jsx` — kelola grup + opsi dalam satu halaman (tambah grup, tambah opsi inline, toggle aktif, urutan, hapus).
- `Products/Create.jsx` & `Edit.jsx` — section "Modifier": attach grup, atur urutan, tabel override delta per opsi; toggle "Lacak stok"; barcode opsional.
- Sidebar: menu **Modifier** di bawah Produk.

### 12.2 Route

Didaftarkan di dalam grup `Route::group(['prefix' => 'dashboard', 'middleware' => ['auth']], ...)` pada `routes/web.php`, sehingga URL publik menjadi `/dashboard/modifiers`.

```php
Route::get('/modifiers', [ModifierController::class, 'index'])->name('modifiers.index');
Route::post('/modifiers/groups', [ModifierController::class, 'storeGroup'])->name('modifiers.groups.store');
Route::patch('/modifiers/groups/{group}', [ModifierController::class, 'updateGroup'])->name('modifiers.groups.update');
Route::delete('/modifiers/groups/{group}', [ModifierController::class, 'destroyGroup'])->name('modifiers.groups.destroy');
Route::post('/modifiers/groups/{group}/options', [ModifierController::class, 'storeOption'])->name('modifiers.options.store');
Route::patch('/modifiers/options/{option}', [ModifierController::class, 'updateOption'])->name('modifiers.options.update');
Route::delete('/modifiers/options/{option}', [ModifierController::class, 'destroyOption'])->name('modifiers.options.destroy');
```

Semua route memakai middleware permission masing-masing.

### 12.3 Permission

```
modifiers-access
modifiers-create
modifiers-edit
modifiers-delete
```

- `PermissionSeeder`: tambahkan ke blok permission dine-in/price-list.
- `RoleSeeder`: super-admin & manager mendapat semuanya; cashier tidak mendapat permission admin (katalog modifier dikirim bersama produk, bukan lewat route admin).
- Setelah seeding, permission cache direset seeder; pengguna lama tetap perlu logout/login.

## 13. Migrasi & rollback

Urutan berkas (semua aditif):

1. `2026_11_25_000001_create_modifier_groups_table.php`
2. `2026_11_25_000002_create_modifiers_table.php`
3. `2026_11_25_000003_create_product_modifier_groups_table.php`
4. `2026_11_25_000004_create_product_modifier_overrides_table.php`
5. `2026_11_25_000005_add_track_stock_to_products_table.php`
6. `2026_11_25_000006_make_product_barcode_nullable.php`
7. `2026_11_25_000007_add_modifier_columns_to_carts_table.php`
8. `2026_11_25_000008_create_cart_modifiers_table.php`
9. `2026_11_25_000009_add_note_to_transaction_details_table.php`
10. `2026_11_25_000010_create_transaction_detail_modifiers_table.php`
11. `2026_11_25_000011_create_dine_order_item_modifiers_table.php`

Catatan:

- Tidak ada backfill; `track_stock` default `true` membuat produk lama berperilaku identik.
- `barcode` nullable mempertahankan unique index; MySQL dan SQLite mengizinkan banyak NULL.
- `down()` untuk barcode akan gagal bila sudah ada baris ber-barcode NULL; ini batasan yang diterima dan didokumentasikan.

## 14. Pengujian

Semua kelas memakai `RefreshDatabase`; produk test memakai `tax_rate = 0`.

| Berkas | Fokus |
|---|---|
| `ModifierServiceTest` | Wajib, max, opsi tak ter-attach, override, opsi non-aktif, delta negatif |
| `CartLineSignatureTest` | Merge by signature, unit berbeda tidak merge, catatan berbeda tidak merge, update qty mempertahankan delta |
| `PricingModifierTest` | Delta masuk `line_total`; diskon persen tidak menghitung delta; bundle memakai delta |
| `CheckoutModifierTest` | Snapshot ke `transaction_detail_modifiers`, catatan tersalin, total benar |
| `ProductTrackStockTest` | `track_stock=false` tidak memotong stok/mutasi/batch dan tidak memblokir jual; composite non-stok |
| `ReorderTrackStockTest` | Produk non-stok tidak masuk usulan pembelian |
| `PosApiModifierTest` | Add/update cart + batch sync menolak opsi invalid; `Sanctum::actingAs($user, ['*'])` |
| `DineInModifierTest` | Submit QR menghitung harga server + snapshot; accept menyalin snapshot |
| `ProductBarcodeNullableTest` | Store/update tanpa barcode berhasil; barcode duplikat ditolak |

Regresi wajib: `CheckoutServiceTest`, test `PricingService` yang ada, dan `php artisan test` penuh.

QA manual (tambahkan ke `docs/testing-manual.md`):

1. Tambah menu dengan 2 grup wajib + 1 opsional; validasi tombol simpan.
2. Ubah qty di cart; harga tidak kehilangan delta.
3. Checkout tunai; struk thermal 58/80mm, web print, dan PDF menampilkan modifier + catatan.
4. Produk `track_stock=false` bisa dijual saat stok 0.
5. Mode offline: tambah menu bermodifier, reconnect, pastikan tersinkron sekali.
6. QR self-order: pesan Latte Large Less Sugar; tampil di status publik dan admin.

## 15. Dokumentasi

- Baru: `docs/features/modifiers.md` (konsep, alur, contoh, batasan).
- Update: `docs/feature-index.md`, `docs/architecture-overview.md`, `docs/testing-manual.md`.
- Update `CHANGELOG.md` saat rilis.

## 16. Estimasi & urutan implementasi

| Tahap | Estimasi |
|---|---|
| Migrasi + model + factory | 1 hari |
| `ModifierService` + CRUD admin + permission | 1,5 hari |
| Cart write path web/API + signature + note | 1 hari |
| Pricing + checkout snapshot + gerbang stok | 1,5 hari |
| POS UI (modal, grid, cart, payload) | 2 hari |
| Dine-in (menu, submit, accept, admin) | 1 hari |
| Struk thermal/PDF/web | 0,5 hari |
| Offline + resource API | 1 hari |
| Test + docs + QA | 1 hari |
| **Total** | **±10 hari developer** |

Urutan pengerjaan mengikuti tabel di atas; setiap tahap harus meninggalkan test suite hijau.

## 17. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| `Transactions/Index.jsx` 2.083 baris | Hanya ekstrak `ModifierModal`; tidak refactor luas |
| `PricingService` rumit | Injeksi delta di satu titik; jangan ubah aturan promo; regresi test |
| `updateCart` menghapus delta | Selalu hitung ulang dari snapshot modifier; ada test khusus |
| Query produk tidak menyertakan `track_stock` | `tracksStock()` fallback `true`; audit semua select |
| Reorder/notifikasi ikut produk non-stok | Filter eksplisit + test |
| Katalog offline usang | Versi skema naik; blokir baris wajib sampai refresh |
| SQLite test | Hanya kolom biasa; tanpa JSON/fulltext |
| Perubahan barcode | Audit `required` di controller, API, import/export, form |

## 18. Kriteria penerimaan

1. Admin dapat membuat grup single/multiple, opsi dengan delta, dan meng-attach-nya ke produk beserta override harga.
2. Kasir dapat menambah produk bermodifier lewat POS, melihat delta di modal dan cart, serta mengubah qty tanpa kehilangan delta.
3. Server menolak opsi tidak valid, grup wajib yang kosong, dan jumlah pilihan di luar min/max.
4. `transaction_details` menyimpan snapshot modifier + catatan; struk thermal, web print, dan PDF menampilkannya.
5. Produk `track_stock=false` dapat dijual tanpa stok, tanpa mutasi/batch, dan tidak muncul di reorder/notifikasi stok rendah.
6. QR self-order mendukung modifier dan harga dihitung server.
7. API POS dan batch sync offline menerima `modifiers[]` + `note` serta menolak opsi invalid.
8. Barcode opsional berfungsi di UI dan API; barcode duplikat tetap ditolak.
9. `php artisan test` dan `vendor/bin/pint` lulus; build Vite sukses.
10. Dokumentasi dan checklist QA diperbarui.

## 19. Pekerjaan lanjutan (di luar Phase A)

- **B:** okupansi meja, table session, open bill, merge/move, split bill, revisi alur accept-before-pay.
- **C:** station dapur, kitchen ticket, KDS, status per item.
- **D:** resep/BOM, depletion bahan, yield, waste, biaya modifier.
- **E:** service charge, tips, pembulatan, nomor antrean.
- **F:** menu engineering, sales mix, daypart, table turnover.