# Getting Started

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Panduan ini membantu developer baru menjalankan aplikasi dari nol sampai bisa login dan mengakses modul dashboard.

## Requirement Minimum

- PHP 8.3+ sesuai kebutuhan Laravel 13
- Composer
- Node.js 18+ + npm
- MySQL / MariaDB
- ekstensi PHP standar Laravel
 - Chrome/Chromium (untuk WhatsApp Gateway — opsional)

 Untuk deployment production yang memakai automation, siapkan queue worker dan scheduler Laravel.
 Jalankan `php artisan schedule:run` setiap menit. WhatsApp Gateway juga memerlukan service Node
 terpisah dan process manager seperti PM2.

## Langkah Setup

```bash
cp .env.example .env
composer install
PUPPETEER_SKIP_DOWNLOAD=true npm install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
# Start all local processes
composer run dev
# Open http://localhost:8000 after the server starts
```

## Server-Side Rendering

Public marketing pages are server-rendered so crawlers receive the title, meta description, canonical, hreflang, H1, and body copy without executing JavaScript.

```bash
# Build the client and the SSR bundle
npm run build

# Start the Inertia SSR service (keep it alive with supervisor/systemd)
php artisan inertia:start-ssr
```

`npm run build` builds both `public/build` and `bootstrap/ssr`. The SSR service listens on `INERTIA_SSR_URL` (default `http://127.0.0.1:13714`). If the service is unavailable, Inertia falls back to client rendering; the server-side meta tags in `resources/views/app.blade.php` still ship. Public pages are excluded from SSR only for non-marketing routes in `HandleInertiaRequests::$withoutSsr`.

## Urutan Bootstrapping yang Disarankan

1. isi konfigurasi database di `.env`
2. jalankan `php artisan migrate --seed`
3. jalankan `php artisan storage:link`
4. jalankan `composer run dev`
5. buka `http://localhost:8000`; pada instalasi pertama aplikasi otomatis membuka wizard `/setup`
6. selesaikan wizard 5 langkah: profil toko → jenis usaha → kategori → **mode cabang (single/multi)** → akun admin
7. login menggunakan akun yang dibuat pada wizard setup

Selama wizard belum selesai, **hanya `/setup` yang bisa dibuka** — landing page dan halaman login/register di-redirect ke wizard oleh middleware `setup.gate`. Detail lengkap per langkah: [setup-wizard.md](features/setup-wizard.md).

Gudang utama tidak diminta di wizard — kode dan namanya diturunkan sesuai mode cabang:

- **Single cabang** → outlet `UTM` (nama toko) + gudang utama `WH-UTM` (`Gudang <nama toko>`, type `main`), tanpa `PUSAT` terpisah.
- **Multi cabang** → outlet `PUSAT` (non-sales, nama toko) + gudang utama `PUSAT` (`main`, nama toko), lalu 1 outlet + 1 gudang per cabang.

Semua langkah 2–4 sekaligus (fresh install, tanpa data demo):

```bash
php artisan migrate:fresh --seed --force
php artisan storage:link
composer run dev
```

`migrate --seed` menjalankan `DatabaseSeeder` (permission, role, payment setting, dine-in setting, **dan data wilayah Indonesia** — 38 provinsi / 514 kabupaten/kota / 83.762 desa dari package `laravolt/indonesia`, dipakai form pelanggan & member). Tanpa ini, dropdown wilayah di form pelanggan kosong.

## Seed Data

`DatabaseSeeder` hanya akan membuat:

- permission
- role
- payment setting awal
- pengaturan dine-in
- data wilayah Indonesia (`RegionSeeder` — dipakai form pelanggan & member)

Tidak ada user, outlet, atau gudang default pada seeder utama. Pada instalasi pertama, buka root aplikasi dan wizard `/setup` akan terbuka otomatis untuk membuat akun admin sekaligus lokasi bisnis: mode **Single cabang** membuat satu outlet `UTM` + gudang utama `WH-UTM`, sedangkan mode **Multi cabang** membuat outlet/gudang `PUSAT` + pasangan outlet/gudang tiap cabang.

Untuk dataset demo lengkap secara eksplisit:

```bash
php artisan db:seed --class=DemoSeeder --force
```

`DemoSeeder` membuat dataset demo Cafeatrya: outlet `TJH`, `CBN`, dan `BGT`, user demo, 47 menu F&B, transaksi, shift, purchasing, inventory, modifier, kitchen station, pricing, dine-in, dan feature coverage. Transaksi penjualan hanya dibuat pada gudang outlet penjualan; tidak ada panggilan gateway pembayaran nyata.

Akun demo yang dibuat:

| Email | Password | Role | Outlet |
|-------|----------|------|--------|
| `arya@gmail.com` | `password` | super-admin | Semua |
| `manager@gmail.com` | `password` | manager | TJH + CBN |
| `cashier@gmail.com` | `password` | cashier | TJH |
| `barista@gmail.com` | `password` | cashier | CBN |
| `barista2@gmail.com` | `password` | cashier | BGT |

Rincian lengkap dataset demo ada di `docs/demo-data.md`.

Alias kompatibilitas berikut juga tersedia:

```bash
php artisan seed:demo --force
```

`DatabaseSeeder` aman untuk instalasi/produksi. Jangan menjalankan `DemoSeeder` atau `seed:demo` pada database produksi karena data operasional demo akan diregenerasi.

Catatan penting:

- fitur yang bergantung pada permission baru sebaiknya selalu diuji setelah `db:seed`
- jika permission terlihat tidak sinkron, logout-login ulang setelah seed selesai

## Setelah Aplikasi Jalan

Cek minimal:

1. `dashboard/settings/store`
2. `dashboard/settings/payments`
3. `dashboard/settings/bank-accounts`
4. `dashboard/settings/target`

## Skenario Multi-Cabang

Jika toko memiliki lebih dari satu cabang, pilih **Multi cabang** pada langkah "Cabang" (`/setup`) lalu isi minimal satu baris per cabang. Contoh untuk Cafeatrya di Bogor:

| Outlet | Nama | `is_sales_enabled` | Gudang |
|--------|------|--------------------|--------|
| `PUSAT` | (nama toko) | `false` — dibuat otomatis, non-sales | `PUSAT` (main) |
| `TJH` | Cafeatrya Tajurhalang | `true` | `WH-TJH` (branch) |
| `CBN` | Cafeatrya Cibinong | `true` | `WH-CBN` (branch) |
| `BGT` | Cafeatrya Bogor Tengah | `true` | `WH-BGT` (branch) |

Untuk bisnis satu toko saja (UMKM rumahan), biarkan mode **Single cabang** (default) — satu outlet `UTM` dan satu gudang utama `WH-UTM` dibuat otomatis dari nama toko, tanpa input cabang dan tanpa `PUSAT` terpisah.

Checkbox **"Cabang pusat juga untuk penjualan"** per baris cabang mengontrol `outlets.is_sales_enabled`. Uncheck bila cabang itu hanya berfungsi sebagai gudang/dapur pusat (stok tanpa kasir) — gudangnya ikut tidak bisa dipakai buka shift.

Setelah setup:

1. Akun Super Admin otomatis terasosiasi ke setiap outlet; kasir baru dibuat lewat `Pengguna` dengan outlet assignment dan satu default outlet.
2. Stok awal cabang: transfer dari `PUSAT → WH-TJH/WH-CBN/WH-BGT` lewat menu **Stock Transfer** atau isi lewat **Stock Opname**.
3. Pengaturan per-cabang (logo, struk, payment gateway, bank account, printer, WhatsApp, target) ada di halaman Settings dengan outlet switcher di navbar.
4. Tutup shift sebelum pindah outlet — selector outlet terkunci selama shift kasir aktif.

## Tips Validasi Cepat

- buka dashboard utama
- buka transaksi kasir
- cek histori transaksi
- cek stock opname / cashier shift / audit logs jika migration fiturnya sudah ada

## Error Umum

- gambar tidak tampil: jalankan `php artisan storage:link`
- payment webhook tidak jalan: cek `APP_URL`
 - modul baru error 500: cek apakah migration fitur sudah dijalankan
 - reminder, reorder, atau campaign tidak berjalan: cek queue worker dan `schedule:run`
 - WhatsApp tidak terkirim: cek `WA_SERVICE_URL`, status device, `wa_enabled`, dan service Node
