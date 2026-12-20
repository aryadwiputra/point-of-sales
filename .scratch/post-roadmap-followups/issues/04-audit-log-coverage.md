# Audit log coverage — lengkapi cakupan mutasi CRUD

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 3.

## Latar belakang

Audit log sudah ada, tetapi cakupannya bergantung pada pemanggilan eksplisit di controller/service — tidak semua mutasi tercatat. Beberapa entitas master data bisa diubah tanpa meninggalkan jejak audit.

## Pekerjaan

1. **Inventarisasi:** daftarkan semua titik mutasi CRUD di aplikasi (buat/update/hapus, termasuk aksi massal dan perubahan status seperti toggle aktif, reset, archive).
   - Kandidat: produk, kategori, customer, supplier, outlet, warehouse, user, role/permission, payment settings, printer settings, bank account, voucher, member.
2. **Cek coverage:** bandingkan inventaris dengan entri `audit_logs` per entitas — mana yang belum memanggil audit.
3. **Isi gap:** tambahkan pemanggilan audit log di titik yang kurang, mengikuti pola existing (action, subject, old/new values, actor, outlet).
4. **Perilaku:** audit mencatat siapa, apa, kapan, nilai lama→baru; mutation gagal tidak meninggalkan entri.
5. **UI:** halaman Audit Log menampilkan entri baru (filter per entitas bila sudah tersedia).

## Test

- Test: create/update/delete tiap entitas yang dienumerasi menghasilkan entri audit dengan old/new values yang benar.
- Test: mutasi gagal (validasi error) tidak mencatat audit.
- Regresi: audit existing (transaksi, stok) tidak berubah bentuk.

## Kriteria selesai

- Semua entitas di inventaris punya entri audit untuk create/update/delete.
- `php artisan test` (suite penuh), `vendor/bin/pint --test` hijau.
- QA browser: ubah beberapa entitas → Audit Log menampilkan entri baru.

## Comments

Resolution: selesai — commit 0c5abde (cakupan audit log master data) + MasterDataAuditTest.
