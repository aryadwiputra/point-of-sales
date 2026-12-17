# Webhook Event API (Outbound)

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Mengirim event transaksi dan stok ke sistem pihak ketiga secara real-time lewat HTTP POST, tanpa perlu polling API.

## Event yang Tersedia

| Event | Kapan dikirim | Sumber |
|---|---|---|
| `transaction.completed` | Transaksi selesai — checkout POS (termasuk sync offline) dan settlement bill dine-in | `App\Events\TransactionCompleted` |
| `stock.updated` | Setiap mutasi stok tercatat (penjualan, penerimaan, transfer, opname, retur, stok awal) | `App\Events\StockMutated` di `StockMutationService::recordMutation` |
| `webhook.test` | Manual lewat tombol "Kirim Test" atau endpoint test API | `WebhookService::sendTest` |

### Envelope

Setiap request mengirim body JSON dengan bentuk:

```json
{
  "id": "UUID event",
  "event": "transaction.completed",
  "created_at": "2026-12-17T10:00:00+07:00",
  "data": {}
}
```

### `data` untuk `transaction.completed`

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | int | ID transaksi |
| `invoice` | string | Nomor invoice |
| `warehouse_id` | int\|null | Gudang transaksi |
| `outlet_id` | int\|null | Outlet dari gudang |
| `cashier_id` | int | User kasir |
| `customer` | object\|null | `{id, name, phone}` |
| `payment_method` | string | `cash`, `split`, `pay_later`, `qris`, dll |
| `payment_status` | string | `paid`, `pending`, `unpaid`, `pending_approval` |
| `order_type` | string\|null | `in_store`, `take_away`, dll |
| `discount` | int | Diskon manual |
| `loyalty_discount_total` | int | Diskon redeem poin |
| `customer_voucher_discount` | int | Diskon voucher |
| `tax_total` | int | Total pajak |
| `shipping_cost` | int | Ongkos kirim |
| `grand_total` | int | Total akhir |
| `discount_approval_status` | string\|null | Status approval diskon bila ada |
| `items` | array | `{id, product_id, product_name, qty, unit_price, price, discount_total}` |
| `created_at` | ISO8601 | Waktu transaksi |

### `data` untuk `stock.updated`

| Field | Tipe | Keterangan |
|---|---|---|
| `mutation_id` | int | ID mutasi stok |
| `product_id` | int | ID produk |
| `product_name` | string\|null | Nama produk |
| `warehouse_id` | int\|null | ID gudang |
| `warehouse_name` | string\|null | Nama gudang |
| `mutation_type` | string | `in`, `out`, `adjustment`, `transfer_in`, `transfer_out`, dll |
| `qty` | int | Jumlah mutasi |
| `stock_before` | int | Stok sebelum mutasi |
| `stock_after` | int | Stok sesudah mutasi |
| `reference_type` | string | Sumber mutasi (`transaction`, `stock_opname`, `goods_receiving`, dll) |
| `reference_id` | int\|null | ID dokumen sumber |
| `notes` | string\|null | Catatan |
| `created_by` | int\|null | User yang mencatat |
| `occurred_at` | ISO8601 | Waktu mutasi |

## Header & Verifikasi Tanda Tangan

| Header | Isi |
|---|---|
| `X-Webhook-Event` | Nama event, mis. `transaction.completed` |
| `X-Webhook-Delivery` | UUID unik pengiriman |
| `X-Webhook-Timestamp` | Unix timestamp (detik) saat request dibuat |
| `X-Webhook-Signature` | `sha256=<hex>` |
| `User-Agent` | `Dikasir-Webhook/1.0` |

Signature = `hash_hmac('sha256', timestamp . '.' . rawBody, secret)`.

Contoh verifikasi di sisi penerima (PHP):

```php
$timestamp = $_SERVER['HTTP_X_WEBHOOK_TIMESTAMP'] ?? '';
$signature = $_SERVER['HTTP_X_WEBHOOK_SIGNATURE'] ?? '';
$rawBody = file_get_contents('php://input');
$expected = 'sha256=' . hash_hmac('sha256', $timestamp . '.' . $rawBody, $secret);

if (! hash_equals($expected, $signature) || abs(time() - (int) $timestamp) > 300) {
    http_response_code(401);
    exit;
}
```

Gunakan `hash_equals` (constant-time) dan tolak timestamp lebih dari 5 menit untuk mitigasi replay.

## Pengiriman, Retry, dan Log

- Request `POST` JSON dengan timeout 5 detik; status `2xx` dianggap sukses.
- Gagal (non-2xx atau error koneksi) diulang sampai **3 percobaan total** dengan jeda 10 detik lalu 60 detik.
- Kegagalan tidak menghentikan checkout/transaksi — pengiriman berjalan lewat job queue (`DeliverWebhookJob`). Pastikan queue worker aktif (`composer run dev` atau `php artisan queue:work`).
- Setiap pengiriman tercatat di `webhook_deliveries` (`attempts`, `response_status`, `response_body`, `last_error`, `delivered_at`, `failed_at`). Endpoint menyimpan `last_success_at` dan `last_failure_at`.
- Hanya endpoint aktif (`is_active = true`) yang berlangganan event terkait yang menerima pengiriman.
- **Retry manual** dari Dashboard: tombol **Kirim Ulang** di 20 pengiriman terakhir untuk delivery yang gagal/menunggu. Percobaan di-reset (kuota penuh lagi), hasil tersimpan sebagai percobaan baru. Delivery yang sudah sukses tidak bisa di-retry.

## Manajemen Endpoint

### Dashboard

**Settings → Webhook** di `/dashboard/settings/webhooks`.

| Aksi | Permission |
|---|---|
| Lihat daftar endpoint & pengiriman | `webhooks-access` |
| Tambah endpoint | `webhooks-create` |
| Edit endpoint / kirim test / retry pengiriman | `webhooks-update` |
| Hapus endpoint | `webhooks-delete` |

Halaman ini juga menampilkan tombol **Salin Secret**, **Kirim Test**, dan 20 pengiriman terakhir. Secret dibuat otomatis (`whsec_...`) jika kolom secret dikosongkan saat membuat endpoint; saat edit, kosongkan untuk mempertahankan secret lama.

### REST API (Sanctum)

| Method | Endpoint | Ability |
|---|---|---|
| GET | `/api/v1/webhooks` | `webhooks-access` |
| POST | `/api/v1/webhooks` | `webhooks-create` |
| GET | `/api/v1/webhooks/{id}` | `webhooks-access` |
| PUT/PATCH | `/api/v1/webhooks/{id}` | `webhooks-update` |
| DELETE | `/api/v1/webhooks/{id}` | `webhooks-delete` |
| POST | `/api/v1/webhooks/{id}/test` | `webhooks-update` |
| GET | `/api/v1/webhooks/{id}/deliveries` | `webhooks-access` |

Payload create/update: `name`, `url` (wajib `http`/`https`), `events[]` (minimal satu dari `transaction.completed`, `stock.updated`), `description`, `is_active`, `secret` (opsional, min. 16 karakter).

Role `super-admin` mendapat semua permission; role `manager` tidak diberi akses webhook karena melibatkan secret integrasi.

## Database

- `webhook_endpoints` — `name`, `url`, `secret` (encrypted cast), `events` (JSON), `description`, `is_active`, `last_success_at`, `last_failure_at`.
- `webhook_deliveries` — `webhook_endpoint_id` (cascade delete), `event`, `delivery_uuid` (unique), `payload` (JSON), `attempts`, `response_status`, `response_body`, `last_error`, `delivered_at`, `failed_at`.

## Keamanan & Batasan

- Secret disimpan terenkripsi (`encrypted` cast) dan disembunyikan dari serialisasi model; hanya ditampilkan lewat halaman/endpoint dengan permission webhook.
- URL wajib `http`/`https`; hanya admin tepercaya yang mengonfigurasi endpoint.
- Signature HMAC-SHA256 dengan timestamp; penerima wajib memverifikasi tanda tangan.
- Belum ada pengiriman ulang manual per-delivery dari dashboard (log tersedia untuk diagnosis).
