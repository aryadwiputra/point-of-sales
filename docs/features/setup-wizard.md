# Setup Wizard

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Dokumen ini menjelaskan wizard instalasi pertama (`/setup`) — satu-satunya halaman yang bisa dibuka sebelum instalasi selesai, dan satu-satunya cara membuat akun admin saat fresh install.

Wizard dirancang untuk dua jenis pengguna:

- **UMKM rumahan** — satu toko, tanpa cabang. Cukup isi profil toko, jenis usaha, kategori, lalu akun admin.
- **Bisnis multi-cabang** — beberapa outlet yang masing-masing punya gudangnya sendiri.

## Gate Sebelum Setup Selesai

Selama `Setting::app_setup_completed` bernilai `false`, **hanya `/setup`** yang bisa dibuka:

| Route | Sebelum setup | Setelah setup |
|-------|---------------|---------------|
| `/setup` | ✅ terbuka | → redirect `/login` |
| `/` (landing), `/login`, `/register`, `/forgot-password`, `/reset-password` | → redirect `/setup` | ✅ terbuka |
| Halaman publik `/fitur`, `/dokumentasi`, `/roadmap`, `/kontribusi` | → redirect `/setup` | ✅ terbuka |

Middleware-nya dua arah, keduanya terdaftar di `bootstrap/app.php`:

| Alias | Kelas | Arah |
|-------|-------|------|
| `setup.gate` | `EnsureSetupGate` | Blokir semua kecuali `/setup` selama belum setup |
| `setup.notinstalled` | `EnsureNotInstalled` | Blokir `/setup` setelah setup selesai |

Route `POST /setup/language` sengaja **di luar** kedua gate: pilihan bahasa harus tetap bisa disimpan setelah setup selesai (dipakai `setLocale`).

Flag-nya di-set oleh `SetupController::store()` lewat `Setting::set('app_setup_completed', true)`. Karena `Setting` memakai `Cache::rememberForever`, reset manual di dev perlu `Setting::forgetCached('app_setup_completed')` — bukan sekadar hapus baris.

## Langkah Wizard

`resources/js/Pages/Setup/Wizard.tsx` — 5 langkah (`STEPS`):

| # | Langkah | Komponen | Isi |
|---|---------|----------|-----|
| 0 | **Profil Toko** | `StoreStep` | `store_name` (wajib), `store_address`, `store_phone`, `store_email`, `store_logo` |
| 1 | **Jenis Usaha** | `BusinessTypeStep` | `business_type` — `food` \| `retail` \| `grocery` \| `fashion` \| `pharmacy` \| `services` |
| 2 | **Kategori Produk** | `CategoriesStep` | `categories[]` — chip per jenis usaha (`setup.categoryOptions.<type>.<key>`) + kategori custom |
| 3 | **Cabang** | `BranchesStep` | `branch_mode` (single/multi) + daftar cabang bila multi |
| 4 | **Akun Admin** | `AccountStep` | `user_name`, `user_email`, `password` |

Validasi client-side per langkah ada di `validateStep()`; validasi penuh ada di `StoreSetupRequest`.

### Persistensi draft

Isi wizard disimpan ke `localStorage` (`setup:wizard-draft`) dengan debounce 300 ms, dipulihkan saat mount — jadi refresh tidak kehilangan data maupun posisi langkah. Draft dihapus setelah submit sukses (`onSuccess`).

Dua jebakan yang sudah diperbaiki dan perlu dijaga:

- `{ step, ...data }` **harus** mengecualikan key `step` dari `data`. `readDraft()` mengembalikan `{...fallback, ...parsed}` sehingga `data` sudah membawa key `step` dari draft lama; tanpa dikecualikan, nilai lama menimpa state `step` dan draft step selalu `0`.
- Tombol bahasa (Indonesia/English) memanggil `i18n.changeLanguage()` + `POST /setup/language`. Jangan menambahkan `useEffect` yang memaksa ulang bahasa dari `props.locale.current` — itu me-revert pilihan user sampai halaman di-refresh.

## Mode Cabang: Single vs Multi

`BranchesStep` menampilkan radio di bagian atas:

| Mode | `branch_mode` | Perilaku |
|------|---------------|----------|
| **Single cabang** (default) | `single` | Daftar cabang disembunyikan; dibuat otomatis satu outlet `UTM` (nama = `store_name`, sales enabled) + satu gudang utama `WH-UTM` (`type = main`, nama `Gudang <store_name>`) milik outlet itu — **tanpa** outlet/gudang `PUSAT` terpisah. Untuk UMKM rumahan: tidak ada input cabang sama sekali. |
| **Multi cabang** | `multi` | Daftar cabang tampil; tiap baris = 1 outlet + 1 gudang cabang. Tombol "Tambah Cabang" menambah baris (maks 10). Kode `PUSAT` dicadangkan dan ditolak oleh validasi. |

`branches` hanya divalidasi saat `multi` (`StoreSetupRequest` menambah rule `branches.*` di dalam `if`). Saat `single`, `branches` boleh kosong.

### Checkbox "Cabang pusat juga untuk penjualan"

Tiap card cabang punya `sales_enabled` (default `true`):

- **Checked** → `outlets.is_sales_enabled = true` → outlet bisa dipakai jualan/shift kasir.
- **Unchecked** → outlet hanya berfungsi sebagai gudang/dapur pusat (stok tanpa kasir).

`OutletAccessService::canSellAtWarehouse()` menolak gudang milik outlet non-sales, jadi checkbox ini langsung menentukan apakah kasir bisa buka shift di gudang itu.

## Yang Dibuat oleh `SetupController::store()`

Semua dalam satu `DB::transaction`:

1. **User admin** — `User::create` + role `super-admin` + `markEmailAsVerified()`.
2. **Locale admin** — dari `session('locale')` (toggle bahasa terjadi sebelum user dibuat), disimpan ke `users.locale` agar `SetLocale` konsisten setelah login.
3. **Mode `single`** — satu outlet `UTM` (`name = store_name`, `is_sales_enabled = true`, `address`/`phone` dari profil toko) + satu gudang `WH-UTM` (`type = main`, `name = "Gudang " + store_name`, `outlet_id` = outlet `UTM`). Tidak ada outlet/gudang `PUSAT`. ID gudang disimpan ke `Setting::setup_warehouse_id`.
4. **Mode `multi`** — outlet `PUSAT` (`name = store_name`, `is_sales_enabled = false`) + gudang `PUSAT` (`type = main`, `name = store_name`, `outlet_id` = outlet `PUSAT`). ID gudang disimpan ke `Setting::setup_warehouse_id`.
5. **Cabang (mode `multi`)** — tiap baris `branches[]` membuat outlet cabang dari `outlet_code`/`outlet_name` (+ `is_sales_enabled`) dan gudang `branch` (`warehouse_code`/`warehouse_name`, fallback `WH-<outlet_code>`/`Gudang <outlet_name>`, `sort_order = index + 1`). Kode `PUSAT` ditolak untuk cabang.
6. **Akses outlet user** — `syncWithoutDetaching`: outlet default user (`UTM` di single, `PUSAT` di multi) `is_default = true`, tiap cabang `is_default = false`.
7. **Kategori** — dari `categories[]` (di-`array_unique`).
8. **Setting toko** — `store_name`, `store_address`, `store_phone`, `store_email`, `store_business_type`.
9. **Flag selesai** — `app_setup_completed = true`.

Setelah sukses: redirect ke `/login` dengan flash `status` = `setup.completed` (banner "Setup complete!"). Halaman login membaca `session('status')`, **bukan** `success`.

## Tidak Ada Input Gudang Utama

Gudang utama **sengaja tidak diminta** di wizard. Kode dan namanya diturunkan sesuai mode:

- **Single**: outlet `UTM` (`name = store_name`) → gudang `WH-UTM` (`type = main`, `name = "Gudang " + store_name`).
- **Multi**: outlet `PUSAT` (`name = store_name`) → gudang `PUSAT` (`type = main`, `name = store_name`, `code = PUSAT`). Jika baris `PUSAT` lama sudah ada (mis. data pra-upgrade), namanya ikut diperbarui ke `store_name`.

Dulu wizard punya field "Kode Gudang Utama" + "Nama Gudang Utama" di langkah akun — redundan karena hasilnya selalu sama dengan outlet utama. Field itu sudah dihapus beserta rules-nya (`warehouse_id`, `warehouse_code`, `warehouse_name`) dan prop `primaryWarehouse`.

Konsekuensi: untuk mengubah nama gudang utama setelah setup, edit outlet/cabang utama di Settings → **Cabang & Gudang** (halaman gabungan outlet + gudang; gudang utama tidak bisa diubah tipenya).

## Idempotensi & Retry

Setup boleh dipanggil ulang (mis. retry setelah error):

- Mode `multi` memakai `Outlet::updateOrCreate` dan `Warehouse::updateOrCreate` untuk `PUSAT`, jadi retry tidak membuat duplikat — `warehouses.code` UNIQUE, match **harus** memakai `code`, bukan `outlet_id` (bisa null saat fresh DB).
- Mode `single` membuat outlet `UTM` + gudang `WH-UTM`; setup hanya bisa dipanggil sekali sebelum `app_setup_completed` menjadi true.
- `Setting::set('setup_warehouse_id', ...)` menimpa nilai sebelumnya.
- Throttle: `POST /setup` memakai `throttle:10,1`.

Catatan: `RefreshDatabase` hanya menjalankan `migrate:fresh`, **bukan** seeder. `DatabaseSeeder` sendiri tidak membuat outlet/gudang — lokasi bisnis sepenuhnya dibuat wizard (`single`: `UTM` + `WH-UTM`; `multi`: `PUSAT` + cabang). Test setup perlu menjalankan `DatabaseSeeder` untuk mereproduksi kondisi instalasi nyata (lihat `SetupWizardTest::test_setup_single_mode_after_system_seed_has_only_one_outlet_and_one_warehouse`).

## Bahasa

| Mekanisme | Implementasi |
|-----------|--------------|
| Toggle di wizard | `i18n.changeLanguage()` + cookie client + `POST /setup/language` |
| Persistensi session | `SetupController::setLocale` → `session()->put('locale', ...)` |
| Persistensi user | `users.locale` (hanya jika user sudah ada) |
| Cookie server-side | `cookie()->queue('locale', $locale, 1 tahun)` — samakan dengan `LanguageController` |
| Render | `SetLocale` middleware: `users.locale` → session → cookie → `Accept-Language` (default `id`) |

Karena `SetLocale` memberi prioritas `users.locale`, pilihan bahasa wizard harus ikut tersimpan ke user — kalau tidak, dashboard akan revert ke Indonesia setelah login.

## Route

| Route | Metode | Middleware | Fungsi |
|-------|--------|-----------|--------|
| `setup.index` | GET | `setup.notinstalled` | Render wizard |
| `setup.store` | POST | `setup.notinstalled`, `throttle:10,1` | Simpan hasil wizard |
| `setup.language` | POST | — (di luar gate) | Simpan pilihan bahasa |

## Halaman Terkait

| Halaman | Route |
|---------|-------|
| Wizard | `/setup` |
| Login | `/login` (terbuka setelah setup) |
| Landing | `/` (terbuka setelah setup) |

## Catatan Teknis

- Wizard adalah satu-satunya Inertia page yang boleh render sebelum `app_setup_completed = true`.
- `SetupController::BUSINESS_TYPES` memetakan 6 jenis usaha → daftar kategori; dikirim sebagai prop `businessTypes` ke `Wizard`, lalu diteruskan ke `BusinessTypeStep`. `CategoriesStep` menerima `selectedType` (hasil resolusi jenis usaha) untuk merender chip kategorinya.
- Kategori bawaan diprefix `__setup:<business_type>:<key>` agar tidak bentrok dengan nama kategori custom; `transform()` menerjemahkan prefix itu balik jadi label terjemahan (`setup.categoryOptions.<type>.<key>`) sebelum dikirim. Kategori custom lolos apa adanya.
- `store_logo` (`nullable|image|max:2048`) diproses: `store()` menyimpannya via `->store('store', 'public')` lalu `Setting::set('store_logo', $path)` — perlu `php artisan storage:link` agar logo tampil.
- Tes terkait: `tests/Feature/Setup/SetupWizardTest.php`, `tests/Feature/Setup/SetupValidationTest.php`.