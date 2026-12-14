# Discount Approval

Discount approval mengontrol diskon yang melewati batas kebijakan sebelum checkout diselesaikan.

## Alur

1. Kasir membuat permintaan diskon pada transaksi.
2. Sistem menyimpan status `pending` dan detail nilai diskon.
3. User dengan permission approval meninjau permintaan.
4. Permintaan dapat `approved` atau `denied` dengan catatan (status di DB adalah `denied`, bukan `rejected` — hanya label UI yang berbunyi "Tolak").
5. Approve/deny lewat `discount-approvals.pending` / `.approve` / `.deny` (permission `discounts-approve`). Threshold dari setting `discount_approval_threshold` + `discount_approval_percent_threshold`. Approval juga dipicu settlement dine-in dan checkout mobile POS, bukan hanya kasir.
5. Checkout hanya memakai diskon yang sudah disetujui.

## Audit dan Permission

Approval menyimpan perubahan status dan aktor pada audit log. Akses kasir dan approver dipisahkan melalui permission discount approval.

## File Sentral

- `app/Http/Controllers/Apps/DiscountApprovalController.php`
- `app/Models/DiscountApprovalLog.php`
- `docs/features/pos-transactions.md`
