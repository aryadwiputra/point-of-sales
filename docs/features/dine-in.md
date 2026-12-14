# Fitur Dine-In (QR Menu)

## Ringkasan

Modul dine-in memungkinkan pelanggan memindai QR code di meja untuk melihat menu dan memesan langsung dariHP mereka. Pesanan masuk ke dashboard staff untuk dikonfirmasi, lalu diproses di kasir.

## Alur Kerja

```
Pelanggan scan QR
  → Lihat menu & pilih item
  → Pilih metode pembayaran (kasir)
  → Pesanan terkirim → status: submitted

Staff lihat pesanan di dashboard
  → Terima (accept) → stok dipotong, lanjut ke kasir
  → Atau Tolak (reject) dengan alasan

Jika bayar di kasir:
  → Staff proses di halaman kasir seperti biasa
```

## Database

### Tabel: `dine_areas`
Area/grouping meja (contoh: Indoor, Outdoor, VIP).

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `name` | string | Nama area |
| `sort_order` | integer | Urutan tampil |
| `is_active` | boolean | Area aktif/nonaktif |

### Tabel: `dine_tables`
Meja individual dengan QR token.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `dine_area_id` | foreignId | Relasi ke area (nullable) |
| `name` | string | Nama meja (contoh: M1, Outdoor-1) |
| `token` | uuid | UUID auto-generate (unik per meja) |
| `capacity` | integer | Kapasitas orang |
| `pos_x` | integer | Posisi grid X (0-24) |
| `pos_y` | integer | Posisi grid Y (0-14) |
| `shape` | enum | `circle` atau `square` |
| `is_active` | boolean | Meja aktif/nonaktif |

### Tabel: `dine_orders`
Header pesanan pelanggan.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `dine_table_id` | foreignId | Meja tujuan |
| `customer_id` | foreignId | (nullable) |
| `access_token` | uuid | Token unik untuk halaman status |
| `status` | enum | submitted/accepted/completed/rejected/cancelled |
| `notes` | text | Catatan pesanan |
| `payment_option` | enum | pay_at_counter / pay_online |
| `payment_method` | string | midtrans/xendit (nullable) |
| `payment_status` | string | pending/paid/failed (nullable) |
| `payment_reference` | string | Reference dari gateway (nullable) |
| `payment_url` | string | URL pembayaran (nullable) |
| `cashier_id` | foreignId | Kasir yang konfirmasi (nullable) |
| `transaction_id` | foreignId | Transaksi terkait (nullable) |
| `subtotal` | integer | Total pesanan |
| `item_count` | integer | Jumlah item |

### Tabel: `dine_order_items`
Item-item dalam pesanan.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `dine_order_id` | foreignId | Header pesanan |
| `product_id` | foreignId | Produk dipesan |
| `unit_id` | foreignId | Unit (nullable) |
| `qty` | integer | Jumlah |
| `price` | integer | Harga saat pemesanan |
| `note` | string | Catatan item (nullable) |

## Pengaturan

Dikontrol via `Setting` table:

| Key | Default | Deskripsi |
|-----|---------|-----------|
| `dine_in_enabled` | true | Fitur dine-in aktif |
| `dine_in_self_order_enabled` | true | Pelanggan bisa pesan sendiri |
| `dine_in_pay_online_enabled` | false (seeder set `'0'`) | Menampilkan tombol "Bayar Online" di QR menu; saat aktif endpoint `/dine/{token}/order` menerima `payment_option: pay_online` |

## Routes

### Admin (dashboard)

| Method | Route | Middleware |
|--------|-------|-----------|
| GET | `/dashboard/dine-areas` | permission:dine-tables-access |
| POST | `/dashboard/dine-areas` | permission:dine-tables-access |
| PATCH | `/dashboard/dine-areas/{area}` | permission:dine-tables-access |
| DELETE | `/dashboard/dine-areas/{area}` | permission:dine-tables-access |
| GET | `/dashboard/dine-tables` | permission:dine-tables-access |
| POST | `/dashboard/dine-tables` | permission:dine-tables-create |
| PATCH | `/dashboard/dine-tables/{table}` | permission:dine-tables-update |
| DELETE | `/dashboard/dine-tables/{table}` | permission:dine-tables-delete |
| GET | `/dashboard/dine-tables/{table}/qr` | permission:dine-tables-access |
| GET | `/dashboard/dine-orders` | permission:dine-orders-access |
| POST | `/dashboard/dine-orders/{order}/accept` | permission:dine-orders-process |
| POST | `/dashboard/dine-orders/{order}/reject` | permission:dine-orders-process |

### Publik

| Method | Route | Deskripsi |
|--------|-------|-----------|
| GET | `/dine/{token}` | Halaman menu publik |
| POST | `/dine/{token}/order` | Submit pesanan |
| GET | `/dine-order/{accessToken}` | Halaman status pesanan |
| GET | `/dine-order/{accessToken}/check` | Endpoint polling status (JSON) |

## Permissions

| Permission | Deskripsi |
|------------|-----------|
| `dine-tables-access` | Lihat area & meja |
| `dine-tables-create` | Tambah area/meja |
| `dine-tables-update` | Edit posisi meja |
| `dine-tables-delete` | Hapus meja |
| `dine-orders-access` | Lihat daftar pesanan |
| `dine-orders-process` | Terima/tolak pesanan |

**Role cashier** mendapat: `dine-orders-access` + `dine-orders-process`

## Fitur Utama

### Floor Plan Editor (SVG Grid)
- Tampilan grid SVG 25x15 cell (40px/cell)
- Drag-and-drop meja untuk reposisi bagi pengguna yang memiliki izin update
- Posisi meja dapat diatur dari form; posisi awal otomatis memilih cell kosong dan validasi membatasi grid ke X 0-24 dan Y 0-14
- Klik atau fokus meja untuk melihat detail dan aksi yang tersedia sesuai izin
- Mode daftar sebagai alternatif, dengan aksi QR tersedia di kedua tampilan
- Filter berdasarkan area dan status aktif/nonaktif; kombinasi filter dipertahankan saat filter lain diubah

### QR Code Generation
- QR berisi URL: `{APP_URL}/dine/{token}`
- Di-generate via `simplesoftwareio/simple-qrcode`
- Download PNG dari dashboard (response `Content-Disposition: inline`, bukan attachment)

### Self-Order Pelanggan
- Pilih kategori & produk
- Keranjang real-time
- Catatan opsional per item
- Opsi: Bayar di Kasir (`pay_at_counter`) selalu ada; "Bayar Online" muncul bila `dine_in_pay_online_enabled` aktif

### Polling Status
- Halaman status auto-refresh setiap 5 detik saat status = submitted
- Notifikasi visual per status (menunggu/diterima/selesai/ditolak)

### Konversi Staff
- Accept: stok dipotong langsung, pesanan siap diproses
- Reject: dengan alasan opsional
- Konfirmasi dari kasir via halaman POS seperti transaksi biasa

## Sessions and bills (Phase B)

Dine-in now uses a table lifecycle:

1. Staff open a table from the floor plan, or the first accepted QR order opens it automatically.
2. Accepted QR orders and staff rounds from POS belong to a session and a bill.
3. Stock leaves inventory at accept, not at settlement. Batch allocations are stored in `dine_order_item_batch_allocations`.
4. Void restores product, warehouse, and batch stock and writes an `in` mutation plus an audit log.
5. Split, move, and merge never touch stock.
6. Settlement creates exactly one Transaction, copies active items and modifiers to `transaction_details`, and creates profit rows from the snapshotted `unit_cost`.
7. Manual discounts above the configured threshold put the bill into `pending_approval`; approval settles it and denial reopens it.

Routes: `dine-sessions.store|close|move|merge` and `dine-bills.submit-cart|void-item|split|settle`.
Permissions: `dine-bills-access` and `dine-bills-process`.

## Pembayaran

Endpoint `/dine/{token}/order` menerima `payment_option: pay_at_counter` (selalu) dan
`pay_online` (bila `dine_in_pay_online_enabled` aktif).

Alur `pay_online`:

1. Pelanggan menekan "Bayar Online" di QR menu → pesanan dibuat dengan `payment_option=pay_online`.
2. `DineOrderController::store` membuat charge QRIS/Midtrans/Xendit via `PaymentGatewayManager`
   (gateway `default_gateway` outlet; Midtrans lebih diprioritaskan), lalu menyimpan
   `payment_url` + `payment_status=pending` pada pesanan.
3. Halaman status pesanan menampilkan tombol "Bayar Sekarang" yang mengarah ke `payment_url`.
4. Saat kasir men-setle bill, bill yang **seluruh** pesannya `pay_online` di-settle sebagai
   `payment_method=pay_online`, `payment_status=paid` **tanpa tender/gateway baru**
   (menghindari bayar dua kali). Campuran `pay_online` + lain → settle normal.

Catatan: `DineOrder.payment_url`/`payment_status` diisi saat submit (bukan saat settle).
Bill settle tetap membuat satu `Transaction`; tagihan prepaid tidak membuat tender tambahan.

## Catatan Teknis

- QR generator: `simplesoftwareio/simple-qrcode`
- Status polling: fetch JSON setiap 5 detik (tanpa broadcast/realtime dependency)
- Stok dipotong saat `accept` — bukan saat submit
- Core POS (`TransactionController`) TIDAK dimodifikasi
- Cart tetap berbasis `cashier_id` — tidak terpengaruh oleh dine-in
