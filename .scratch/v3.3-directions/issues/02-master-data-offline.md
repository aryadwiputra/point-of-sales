# Master data offline lebih luas

Status: ready-for-human

Dibuat: 2026-12-20

Sumber: `.scratch/v3.3-directions/spec.md` — Fase B.

## Latar belakang

Store `products/customers/pricing` sudah ada di offlineDb. Master data kasir lain
(kategori, region, member, supplier) belum di-cache, sehingga sebagian alur offline
tergantung koneksi.

## Pekerjaan

1. Cache offline: kategori, region (provinsi/kab/kec/desa), member, supplier — store
   `_categories`, `_regions`, `_members`, `_suppliers` dengan TTL + invalidasi saat online.
2. Tambah ke cart offline dari cache; harga mengikuti price list offline.
3. Pastikan split payment offline (v3.2.0) tetap jalan dengan master data baru.

## Test

Tambah keranjang offline dengan produk dari cache; region tersedia di form customer offline.

## Kriteria selesai

Seluruh alur kasir harian berjalan penuh offline; suite penuh hijau.

## Comments
