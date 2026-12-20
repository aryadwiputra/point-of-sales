# Integrasi ekosistem: kurir + akuntansi

Status: ready-for-human

Dibuat: 2026-12-20

Sumber: `.scratch/v3.3-directions/spec.md` — Fase C.

## Latar belakang

Integrasi hari ini hanya Midtrans/Xendit (payment) dan WhatsApp. Belum ada kurir
pengiriman maupun konektor akuntansi.

## Pekerjaan

1. Kurir pengiriman (keputusan per fase: Biteship/Kurir/RajaOngkir) untuk ongkir + label
   pengiriman pada transaksi pengiriman; fallback manual.
2. Konektor akuntansi: ekspor jurnal penjualan & pembelian (CSV/Excel mapping), minimal
   satu konektor penuh.

## Test

Kalkulasi ongkir; ekspor jurnal menghasilkan baris yang benar; webhook
`transaction.completed` membawa data kurir bila ada.

## Kriteria selesai

Satu kurir + satu konektor akuntansi berfungsi end-to-end; suite penuh hijau; docs baru.

## Comments
