# Demo Data

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Panduan ini menjelaskan cara mengisi aplikasi dengan dataset demo yang lengkap agar siapa pun yang
melakukan `git clone` dapat langsung mencoba seluruh fitur tanpa menyiapkan data secara manual.

Demo ini memakai satu brand fiktif, **Cafeatrya** — coffee shop & eatery dengan tiga cabang di Bogor —
supaya seluruh data (menu, bahan baku, supplier, pelanggan, hingga laporan) konsisten dengan bisnis F&B.

> **Peringatan:** `DemoSeeder` **meregenerasi** data operasional (transaksi, produk, pelanggan, dll).
> Jangan pernah menjalankannya pada database produksi.

## Cara Menjalankan

Setelah `composer install`, `npm install`, dan `php artisan migrate --seed`:

```bash
# Cara 1 — command khusus (merekomendasikan konfirmasi sebelum jalan)
php artisan seed:demo

# Cara 2 — tanpa prompt konfirmasi
php artisan seed:demo --force

# Cara 3 — panggil seeder langsung
php artisan db:seed --class=DemoSeeder --force
```

Semua cara di atas menjalankan rantai seeder yang sama dan mengeset `app_setup_completed = true`,
sehingga aplikasi langsung siap dipakai (tidak perlu melewati wizard `/setup`).

Foto menu sudah disimpan di `database/seeders/assets/menu/` dan disalin ke storage saat seeding,
jadi proses ini tidak membutuhkan koneksi internet.

## Akun Demo

| Email | Password | Role | Akses Outlet |
|-------|----------|------|--------------|
| `arya@gmail.com` | `password` | super-admin | Semua outlet (TJH, CBN, BGT) |
| `manager@gmail.com` | `password` | manager | TJH + CBN |
| `cashier@gmail.com` | `password` | cashier | TJH (Tajurhalang) |
| `barista@gmail.com` | `password` | cashier | CBN (Cibinong) |
| `barista2@gmail.com` | `password` | cashier | BGT (Bogor Tengah) |

Catatan:

- **super-admin** — akses penuh ke seluruh modul dan seluruh outlet.
- **manager** — akses operasional lengkap (produk, stok, purchasing, transaksi, laporan, CRM,
  diskon) lintas outlet yang ditugaskan, tetapi **tanpa** administrasi users/roles/permissions,
  outlet, atau update kredensial payment gateway.
- **cashier/barista** — transaksi POS, buka/tutup shift, tambah pelanggan, bayar piutang/hutang,
  dan memproses pesanan dine-in di outlet masing-masing.

Semua akun demo dibuat dengan email yang sudah terverifikasi. Email verification kini dinonaktifkan
secara global (lihat `docs/configuration.md`), jadi login langsung masuk ke dashboard.

## Ringkasan Dataset

`DemoSeeder` memanggil beberapa seeder secara berurutan:

| Seeder | Isi |
|--------|-----|
| `DemoOutletSeeder` | Outlet `PUSAT` (dapur pusat, non-penjualan), `TJH`, `CBN`, `BGT` + gudang `PUSAT`, `WH-TJH`, `WH-CBN`, `WH-BGT` |
| `UserSeeder` | Lima akun demo di atas dengan role dan penugasan outlet |
| `SampleDataSeeder` | 10 pelanggan, 5 supplier, 7 kategori F&B, 47 produk (foto lokal), stok per cabang, voucher, 14 transaksi lintas cabang, piutang katering, dan hutang supplier |
| `OperationalCoreSeeder` | Shift kasir per cabang (histori + aktif), penugasan transaksi ke shift, dan retur penjualan |
| `FeatureCoverageSeeder` | Profil toko Cafeatrya, target, pajak, printer, WhatsApp, loyalty, diskon, bank account, payment setting, alur PO→GR→retur supplier, stock opname, dan audit log |
| `FeatureDemoSeeder` | Modifier menu, kitchen station + routing KDS, dine-in multi-area, split payment, unit konversi, batch & FEFO, produk komposit, pricing rule, price list, segment & campaign, stock transfer, approval diskon, dan loyalty history |

## Menu & Kategori

Katalog demo murni F&B:

| Kategori | Contoh Produk | Barcode |
|----------|---------------|---------|
| Coffee | Espresso, Kopi Susu Gula Aren, Cappuccino, V60 Single Origin | `KOP-0001`…`KOP-0009` |
| Non-Coffee | Matcha Latte, Chocolate, Teh Tarik, Lemon Tea | `NCP-0001`…`NCP-0006` |
| Makanan Ringan | Croissant Butter, Cinnamon Roll, French Fries, Tahu Crispy | `SNK-0001`…`SNK-0006` |
| Makanan Berat | Nasi Goreng Kampung, Ayam Geprek, Rice Bowl Katsu, Chicken Steak | `MKN-0001`…`MKN-0007` |
| Dessert | Cheesecake Slice, Brownies Fudge, Banana Split, Panna Cotta | `DSR-0001`…`DSR-0004` |
| Bahan Baku | Biji Arabika Gayo, Susu UHT, Oat Milk, Gula Aren, Cup 16oz | `BBK-0001`…`BBK-0012` |
| Retail | House Blend 250g, Tumbler, Tote Bag | `RTL-0001`…`RTL-0003` |

Fitur F&B yang ikut terisi:

- **Modifier** — Ukuran, Suhu, Level Gula, Pilihan Susu, Extra Shot, dan Topping, dengan override
  harga per produk (contoh: oat milk lebih mahal di Kopi Susu Gula Aren).
- **Kitchen station** — Bar, Hot Kitchen, dan Pastry di setiap outlet, lengkap dengan mapping
  kategori → station sehingga tiket KDS otomatis terbagi.
- **Dine-in** — 3 area & 8 meja di Tajurhalang, 4 meja di Cibinong, satu bill aktif dengan modifier.
- **Resipi** — Nasi Goreng Kampung sebagai produk komposit (beras, telur, minyak).
- **Batch & kedaluwarsa** — biji kopi, susu UHT, oat milk, dan croissant dengan tanggal berbeda.
- **Unit** — cup per box, susu per liter/karton.

## Data Per Outlet

- **PUSAT** — dapur & gudang pusat, `is_sales_enabled = false`; tidak ada transaksi penjualan.
- **TJH / CBN / BGT** — outlet penjualan dengan gudang cabang masing-masing.
- Stok cabang diisi proporsional terhadap stok dapur pusat (TJH 50%, CBN 35%, BGT 25%), lalu
  `products.stock` disinkronkan sebagai agregat global.
- Transaksi demo tersebar di ketiga cabang dengan metode bayar cash, QRIS, transfer bank, dan split.
- Skenario multi-outlet/multi-gudang lebih lengkap ada di `docs/getting-started.md` bagian
  **Skenario Multi-Cabang**.

## Reset Dataset

Jalankan ulang salah satu perintah di atas. Seeder bersifat idempoten untuk entitas utama
(outlet, user, produk) dan akan meregenerasi transaksi/operasional terkait.

## Kredit Foto

Foto menu demo berasal dari Wikimedia Commons dengan lisensi bebas. Daftar lengkap sumber, penulis,
dan lisensi tiap file ada di `database/seeders/assets/menu/CREDITS.md`.

## Seeder Produksi vs Demo

| Seeder | Aman untuk produksi? | Isi |
|--------|----------------------|-----|
| `DatabaseSeeder` (default `migrate --seed`) | Ya | Permission, role, payment setting, dine-in setting, data wilayah Indonesia, gudang `PUSAT` |
| `DemoSeeder` / `seed:demo` | Tidak | Dataset demo lengkap + akun demo |