# Receivables

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Mencatat piutang pelanggan yang berasal dari transaksi `pay_later` dan menyediakan alur pelunasan bertahap.

## Fitur Saat Ini

- list piutang
- filter status, customer, invoice, due date
- detail piutang
- pembayaran parsial
- status `unpaid`, `partial`, `paid`, `overdue`
- **approval pembayaran**: pembayaran di atas threshold disimpan sebagai `pending` dan tidak
  menyentuh saldo piutang sampai disetujui
- PDF receivable
- reminder jatuh tempo dan overdue melalui automation CRM
- pengiriman langsung melalui WhatsApp jika service aktif dan device terhubung

## Halaman dan Route

- `dashboard/receivables`
- `receivables.show`
- `receivables.pay`
- `receivables.aging`
- `receivables.customer-statement`
- `receivables.collection-notes`
- `receivables.share-campaign`
- `receivable-approvals.pending`
- `receivable-approvals.approve`
- `receivable-approvals.deny`
- `aging.index` (halaman aging bersama receivable + payable)
- `pdf.receivables.show`

## Permission

- `receivables-access`
- `receivables-pay`
- `receivables-approve-payments` (halaman approval; role manager mendapat ini otomatis, cashier tidak)

## Alur User

1. checkout `pay_later` membuat receivable
2. user memantau daftar piutang
3. user mencatat pembayaran
4. jika `receivable_payment_approval_threshold` aktif dan nominal melewatinya, pembayaran
   disimpan `pending`; saldo `paid` **tidak** berubah
5. approver membuka Approval Pembayaran Piutang, menyetujui atau menolak (dengan catatan)
6. sistem menghitung ulang `paid` dari pembayaran berstatus `approved` saja, lalu menyinkronkan
   `status` dan `payment_status` transaksi

## Integrasi Data

- `receivables`
- `receivable_payments` — kolom `approval_status` (`approved`/`pending`/`denied`),
  `approved_by`, `approved_at`, `approval_note`
- `transactions`
- `customers`
- `bank_accounts`
- `settings` — `receivable_payment_approval_threshold` (0 = nonaktif)

## Efek Bisnis Penting

- pembayaran receivable ikut memengaruhi `payment_status` transaksi terkait
- sales return dapat mengoreksi total receivable jika retur berasal dari transaksi piutang
- saldo `paid` selalu dihitung ulang dari pembayaran `approved`, jadi pembayaran pending/denied
  tidak pernah menggembungkan piutang yang sudah lunas
- aging, statement pelanggan, dan collection rate memakai jumlah `approved` yang sama

## Reminder dan Delivery

Reminder dapat dibuat untuk jatuh tempo, overdue, dan repeat order. Command scheduler
menghasilkan pekerjaan reminder secara berkala. Delivery dapat menggunakan WhatsApp
Gateway jika `wa_enabled=true` dan device sudah terhubung; jika tidak, campaign dapat
ditangani melalui link WhatsApp atau follow-up manual.

## Approval Pembayaran

Threshold disimpan di `settings.receivable_payment_approval_threshold` (rupiah; `0` = approval
nonaktif, semua pembayaran langsung berlaku).

- Nominal `<=` threshold → langsung `approved`, saldo berubah seketika.
- Nominal `>` threshold → `pending`; halaman detail piutang menampilkan badge
  "Menunggu Persetujuan" dan saldo tidak berubah.
- Menyetujui → status `approved`, saldo ditambah, status receivable dan `payment_status`
  transaksi disinkronkan.
- Menolak → status `denied` dengan catatan; saldo tetap.
- Total tetap dijaga: menyetujui pembayaran yang membuat total melampaui `total` piutang
  ditolak dengan validasi.

API: `POST /api/v1/receivables/{id}/pay` mengembalikan `202` + `pending_approval: true` saat
menunggu persetujuan; `GET /api/v1/receivable-approvals` serta `POST .../approve` dan
`.../deny` memakai ability `receivables-approve-payments`.

## File Sentral

- `app/Http/Controllers/Apps/ReceivableController.php`
- `app/Actions/Receivables/PayReceivableAction.php` — `record` / `approve` / `deny`
- `app/Queries/Receivables/ReceivableApprovalQuery.php`
- `app/Enums/PaymentApprovalStatus.php`
- `resources/js/Pages/Dashboard/Receivables`
- `resources/js/Pages/Dashboard/ReceivableApprovals.tsx`
