# Customer Portal (Self-Service)

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Pelanggan bisa melihat invoice, status pembayaran, dan membayar piutang secara online tanpa perlu login — cukup melalui link yang dibagikan. Untuk pelanggan terdaftar, ada juga portal pelanggan yang merangkum voucher, poin, dan riwayat pesanan.

## Fitur Saat Ini

### Portal Invoice (per transaksi)

- **Invoice detail** — lihat item, harga, diskon, PPN, total
- **Status pembayaran** — Lunas, Menunggu, Belum Lunas
- **Satu invoice saja** — token transaksi hanya membuka invoice tersebut
- **Bayar piutang online** — jika status `pay_later` dan belum Lunas, ada tombol "Bayar Sekarang" yang mengarah ke payment gateway
- **Token-based access** — URL unik per transaksi, tidak bisa ditebak (UUID v4)
- **Guest layout** — halaman publik, tidak perlu login
- **Share button** — di halaman print transaksi, copy link portal ke clipboard

### Portal Pelanggan (per customer)

Halaman publik `/portal/customers/{portal_token}` yang menampilkan data milik satu pelanggan:

- **Profil & membership** — nama, kode member, tier, poin; statistik poin, total belanja, jumlah transaksi, dan tanggal member sejak (hanya untuk member loyalitas)
- **Voucher Saya** — daftar voucher milik pelanggan (maks. 50), voucher aktif diurutkan lebih dulu, lengkap dengan status (Aktif, Terpakai, Kedaluwarsa, Terjadwal, Nonaktif), nilai diskon, minimum belanja, dan masa berlaku
- **Riwayat Poin** — 30 mutasi poin terakhir (tipe, delta poin, saldo setelahnya, referensi, catatan, waktu)
- **Riwayat Pesanan** — 30 transaksi terakhir pelanggan; tiap baris menautkan ke invoice portal via `transactions.access_token`
- **Salin Link Portal** — tombol di halaman detail Customer (`/dashboard/customers/{id}`) dan detail Member (`/dashboard/members/{id}`) untuk menyalin link portal atau membukanya di tab baru
- **Layout publik** — memakai `PublicLayout`, tidak perlu login

## Keamanan

- Token akses: UUID v4 — tidak bisa ditebak
- Token invoice hanya untuk 1 invoice; token pelanggan hanya mengembalikan data pelanggan itu sendiri
- `customers.portal_token` disembunyikan dari serialisasi model (`$hidden`) dan tidak pernah ikut props Inertia lain
- Tidak ada data sensitif yang ditampilkan
- Rate limit per IP (`throttle:10,1` untuk halaman portal) + header `Cache-Control: no-store`

## Database

- `transactions.access_token` — UUID, unique
- `receivables.access_token` — UUID, unique
- `customers.portal_token` — UUID v4, unique, nullable; dibuat otomatis saat customer baru dibuat dan di-backfill saat pertama kali link portal dibuka dari halaman detail
- Token auto-generated saat transaksi/customer dibuat

## Halaman dan Route

| Route | Fungsi | Auth |
|-------|--------|------|
| `portal.transaction` | Lihat detail transaksi | Token transaksi |
| `portal.customer` | Lihat voucher, poin, dan riwayat pesanan pelanggan | Token pelanggan (`customers.portal_token`) |
| `portal.receivable.pay` | Bayar piutang via payment gateway | Token transaksi |

## Sharing Flow

### Invoice

1. Kasir selesai checkout
2. Di halaman print, klik tombol "Share"
3. Link portal otomatis tercopy ke clipboard
4. Kasir kirim link ke customer via WhatsApp
5. Customer buka link → lihat invoice → bayar jika perlu

### Portal Pelanggan

1. Buka detail Customer atau Member di dashboard
2. Klik **Salin Link Portal** (atau tautan **Portal Pelanggan** untuk membuka langsung)
3. Kirim link ke pelanggan
4. Pelanggan buka link → lihat voucher, poin, dan riwayat pesanan; klik pesanan untuk membuka invoice-nya
