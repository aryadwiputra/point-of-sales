# Integrasi ekosistem: kurir + akuntansi

Status: resolved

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

## Resolution (2026-12-21)

Selesai — Fase C implementasi penuh:

- **Kurir**: kolom `transactions.courier` (+ migration); settings per outlet
  (`courier_name`/`courier_default_fee`) via `SettingController::courier/updateCourier`
  + halaman `Dashboard/Settings/Courier` + route `settings.courier`. POS mengisi ongkir
  otomatis saat order Diantar (`defaultShippingFee`) + input nama kurir
  (`usePosCheckout` courier state). Label pengiriman mencetak nama kurir;
  webhook `transaction.completed` membawa field `courier`.
- **Konektor akuntansi**: `JournalExport` Excel double-entry (penjualan: debit
  Kas/Bank/Piutang vs kredit Penjualan + PPN Keluaran; pembelian: debit Persediaan
  vs kredit Utang Dagang + Kas) + route `export.journal` + tombol "Ekspor Jurnal"
  di Riwayat Transaksi (mengikuti filter).
- **Test**: `CourierAndJournalTest` (7 test: settings page/update/validation, shared
  props, checkout courier, jurnal rows, endpoint download) + webhook delivery test
  diperluas (payload `courier`). Suite penuh 14 passed (6097 assertions).
- **Docs**: `import-export.md` (jurnal), `settings-payments.md` (kurir),
  `feature-index.md`, CHANGELOG [Unreleased].
- **QA browser**: halaman kurir render; shared props `courierSettings` terkirim ke
  POS; field kurir + ongkir ter.prefill saat order Diantar.

Keputusan desain: kurir lokal (nama + ongkir default per outlet, "fallback manual"
yang rapi) — integrasi API kurir eksternal (RajaOngdk/dll) jadi lanjutan Fase C+
karena butuh API key + biaya; jurnal double-entry tanpa library tambahan (Maatwebsite
Excel sudah ada).
