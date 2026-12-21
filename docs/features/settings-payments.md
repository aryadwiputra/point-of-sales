# Settings & Payments

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Mengelola konfigurasi bisnis dan pembayaran yang dipakai aplikasi secara operasional.

## Fitur Saat Ini

- payment gateway settings
- bank account management
- store profile settings
- target penjualan
- **kurir pengiriman** (Fase C v3.3) — nama kurir + ongkir default per outlet

## Halaman dan Route

- `dashboard/settings/payments`
- `dashboard/settings/bank-accounts`
- `dashboard/settings/store`
- `dashboard/settings/target`
- `dashboard/settings/courier`

## Permission

- `payment-settings-access`
- `dashboard-access` untuk profil toko, target, dan kurir

## Alur User

1. admin mengatur gateway pembayaran
2. admin menambah rekening bank aktif
3. admin mengatur profil toko
4. admin mengisi target penjualan
5. admin mengatur kurir + ongkir default (opsional; POS mengisi ongkir otomatis saat order Diantar)

## Integrasi Data

- `payment_settings`
- `bank_accounts`
- `settings` (termasuk `courier_name` / `courier_default_fee`)
- transaksi (kolom `courier` pada order Diantar) dan receivable/payable payment yang memakai bank account

## Efek Bisnis Penting

- payment gateway settings memengaruhi checkout
- bank account aktif memengaruhi transfer manual dan pembayaran finansial lain
- `APP_URL` yang salah dapat membuat webhook tidak usable
- nama kurir tercetak di label pengiriman dan ikut terkirim pada webhook `transaction.completed`

## Batasan Saat Ini

- payment gateway tetap memerlukan konfigurasi provider di luar aplikasi
- warning webhook ditampilkan, tetapi deployment publik tetap tanggung jawab environment

## File Sentral

- `app/Http/Controllers/Apps/PaymentSettingController.php`
- `app/Http/Controllers/Apps/BankAccountController.php`
- `app/Http/Controllers/Apps/SettingController.php`
