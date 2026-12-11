# Appearance & Modern Theme

Kembali ke indeks dokumentasi: `docs/README.md`

## Tujuan

Menyimpan preferensi tampilan per akun dan menerapkan tema di seluruh area aplikasi yang sudah masuk, tanpa mengubah route bisnis, permission, atau perilaku transaksi.

## Halaman dan Route

| Route | Nama | Akses |
|-------|------|-------|
| `GET /dashboard/appearance` | `appearance.edit` | user login |
| `PUT /dashboard/appearance` | `appearance.update` | user login |
| `PATCH /dashboard/appearance/mode` | `appearance.mode` | user login |

`GET /dashboard/appearance` merender halaman pengaturan sesuai preferensi akun. Tautan tersedia dari ikon palet di navbar klasik dan dari topbar/menu pengguna tema modern.

## Preferensi

Disimpan di tabel `users` (migration additive, default aman):

- `appearance_theme`: `classic` (default) atau `modern`
- `appearance_mode`: `light`, `dark`, atau `system` (default)
- `appearance_color`: `indigo` (default), `emerald`, `rose`, `amber`, `cafe` (Cafe Noir)
- `appearance_font`: `inter` (default), `jakarta`, `system`

Nilai tersimpan yang tidak dikenal jatuh ke default. Hanya user yang sedang login yang diubah; tidak ada pemilik dari payload. Payload divisualkan lewat shared props `appearance` dan kolom mentah disembunyikan dari serialisasi `auth.user`.

## Resolusi Halaman

- Registry modern ada di `config/appearance.php` → `modern_pages`.
- `App\Support\Appearance\Appearance::page()` hanya mengganti halaman yang terdaftar saat tema akun `modern`.
- Halaman Modern terdaftar: `Dashboard/Index`, `Dashboard/Products/Index`, `Dashboard/Products/Create`, `Dashboard/Products/Edit`, dan `Settings/Appearance`. Form produk tetap memakai logika bersama selama migrasi UI domain berlangsung.
- Halaman lain menggunakan komponen bersama. `Layouts/DashboardLayout` memilih shell klasik atau modern berdasarkan preferensi akun; POS mempertahankan shell kasirnya dan menggunakan token tema yang dipilih.
- Komponen khusus modern berada di `resources/js/Themes/Modern/Pages/`. Token bersama serta lapisan kompatibilitas untuk komponen yang masih menggunakan kelas klasik ada di `Themes/Modern/styles/`.

## Menyimpan

Form mengirim `PUT` tervalidasi ke `appearance.update`. Setelah sukses, browser memuat ulang halaman asal agar bundle, CSS, SSR/client, dan layout konsisten. Jika gagal validasi, pilihan efektif sebelumnya tetap berlaku dan pesan error tampil di form.

## Konsistensi Mode Lintas Tema

Mode akun (`light`/`dark`/`system`) berlaku di kedua tema, bukan hanya tema modern:

- `ThemeSwitcherContext` menggunakan mode akun: `light` → terang, `dark` → gelap, `system` → `prefers-color-scheme`. Perubahan preferensi sistem diikuti selama aplikasi terbuka. Layout klasik (`DashboardLayout`, `POSLayout`) memakai state yang sama.
- Preload `setInitialTheme` di Blade root menerapkan aturan identik sebelum React mount, memakai `data-appearance-mode` yang sudah di-stamp.
- Context menyetel class `dark` pada `body` untuk kedua tema; CSS modern mengikuti mode dan preferensi sistem yang sama.
- Tombol toggle klasik menyimpan hanya mode terang atau gelap pada akun, sehingga tidak menimpa tema, warna, atau font yang diubah dari perangkat lain. Untuk pengunjung tanpa akun, toggle disimpan di `localStorage`.

## Tema Modern

- Token semantik dan preset warna/font ada di `Themes/Modern/styles/modern.css`, scoped ke `.modern-theme` (dan `.modern-theme-tokens` untuk portal dialog). Preset `cafe` memakai aksen emas Cafe Noir; pilihan warna akun yang sudah ada tetap dipertahankan. Permukaan Modern memakai warna netral pada mode terang dan gelap.
- Shell dashboard memakai sidebar desktop mengambang yang ringkas dengan ikon dan melebar saat hover atau fokus keyboard, serta drawer mobile dengan focus trap/escape. Header memuat konteks halaman, outlet aktif, notifikasi, dan menu akun untuk bahasa, panduan, mode terang/gelap cepat, profil, serta pengaturan tampilan.
- Header POS modern menampilkan outlet, status shift, jam, notifikasi, fullscreen, dan menu akun; navigasi serta tindakan menyesuaikan ruang layar. Status offline dan antrean sinkronisasi tetap terlihat di bawah header.
- Dashboard dan daftar produk memakai props/route/aksi yang sama dengan versi klasik, termasuk permission, pencarian, pagination (`per_page` & ringkasan halaman), seleksi, cetak barcode untuk halaman yang ditampilkan, import/export, create/edit/delete (termasuk aksi sentuh mobile), panduan tour (`data-tour`), dan state kosong. Dashboard memprioritaskan penjualan hari ini, transaksi terbaru, dan stok menipis. Form produk bersama menyajikan informasi dasar sebelum gambar pada Modern.
- Form tampilan menandai perubahan yang belum disimpan (`unsavedChanges`) dan menyediakan tombol Reset sebelum dikirim ke server.
- Mode `system` mengikuti `prefers-color-scheme`; pilihan eksplisit tidak berubah saat sistem berubah.
- Font memakai daftar terbatas dan fallback sistem; aplikasi tetap terbaca jika font eksternal gagal dimuat.

## Cakupan dan batasan

- Halaman dashboard yang memakai layout bersama dan POS mengikuti tema akun. Halaman publik dan sebelum login memakai preferensi guest; dokumen cetak mempertahankan format cetaknya.
- Sebagian halaman dan komponen POS masih menggunakan komponen bersama dengan lapisan kompatibilitas visual; migrasi seluruh domain menjadi implementasi Modern khusus belum selesai. Perubahan khusus halaman harus diperiksa pada kedua tema.
- Densitas bukan kontrol user.
- Tema klasik tetap default; modern adalah opt-in dan dapat dikembalikan lewat tombol **Kembali ke klasik** atau dengan memilih tema Klasik lalu menyimpan.
- Dashboard tetap mengikuti konfigurasi `withoutSsr` yang sudah ada; pemilihan komponen tetap deterministik di server untuk initial response dan client navigation.

## Verifikasi

- `php artisan test --filter=AppearancePreferenceTest`
- `npm run typecheck`, `npm run lint`, `npm test`
- `npm run build` (client + SSR)
- Browser: pilih modern, refresh, buka halaman dashboard lain dan POS, ganti mode/warna/font, lalu kembali ke klasik.
