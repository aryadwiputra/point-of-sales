# Audit Logs

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Menyediakan jejak aktivitas untuk perubahan penting di modul sensitif agar developer dan admin bisa melakukan penelusuran perubahan.

## Fitur Saat Ini

- list audit log
- filter berdasarkan user, module, event, tanggal, dan keyword
- detail audit log
- before / after payload
- meta tambahan
- ip address dan user agent

## Halaman dan Route

- `dashboard/audit-logs`
- `audit-logs.show`

## Permission

- `audit-logs-access`

## Modul yang Sudah Terintegrasi

Audit log dicatat pada aksi penting berikut (semua `created`/`updated`/`deleted` dengan payload sebelum/sesudah):

**Master data & settings**

- kategori, pelanggan, member, customer segment
- supplier, unit, outlet, warehouse
- modifier group & modifier option
- user, role, permission, payment settings, printer/appearance settings
- bank account, product, webhook endpoint, discount approval

**Operasional & keuangan**

- cashier shift open / close / force close
- sales return create / update / complete
- konfirmasi pembayaran transaksi
- stock mutation, stock transfer, stock opname, goods receiving
- purchase order, supplier return, dine-in bill settlement
- webhook delivery retry manual (`webhook_delivery.retried`)

Semua memanggil `AuditLogService::log()` dengan actor, deskripsi, dan payload `before`/`after` bila ada.

## Integrasi Data

- `audit_logs`
- relasi ke `users`
- relasi polymorphic ke model yang diaudit bila tersedia

## Efek Bisnis Penting

- audit log bukan pengganti authorization
- audit log membantu analisis perubahan, terutama pada konfigurasi, transaksi, dan inventory-adjacent flow

## Batasan Saat Ini

- cakupan event bergantung pada controller/service yang secara eksplisit memanggil `AuditLogService`
- mutasi via seeder/importer/queue internal (mis. sync otomatis segment) belum dicatat

## File Sentral

- `app/Http/Controllers/Apps/AuditLogController.php`
- `app/Services/AuditLogService.php`
