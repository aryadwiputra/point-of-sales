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
- `appearance_density`: `comfortable` (default) atau `compact`

Nilai tersimpan yang tidak dikenal jatuh ke default. Hanya user yang sedang login yang diubah; tidak ada pemilik dari payload. Payload divisualkan lewat shared props `appearance` dan kolom mentah disembunyikan dari serialisasi `auth.user`.

## Resolusi Halaman

- Registry modern ada di `config/appearance.php` → `modern_pages`.
- `App\Support\Appearance\Appearance::page()` hanya mengganti halaman yang terdaftar saat tema akun `modern`.
- **91 entri** terdaftar di `config/appearance.php` → `modern_pages`, mencakup dashboard, master data (kategori, pelanggan, supplier, pricing rules, modifier, akses), dine-in, kitchen, users/roles/permissions, reports, stock, purchasing, finance, CRM, settings, members, sales returns, cashier shifts, audit logs, dan profil. Lihat registry itu sebagai sumber tunggal yang benar — daftar di dokumen ini sengaja tidak diulang agar tidak basi.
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

## Plugin & tema (Fase D v3.3)

Plugin pihak ketiga dapat mendaftarkan tema appearance sendiri. Mekanismenya:

- Plugin hidup di `plugins/` (namespace PSR-4 `Plugins\`), satu ServiceProvider per plugin, diaktifkan lewat `config/plugins.php` (`enabled`).
- Saat boot, plugin memanggil `Appearance::registerTheme('<slug>')` untuk menambah slug ke preset `appearance.themes` — otomatis tervalidasi (`UpdateAppearanceRequest`) dan tersimpan di kolom `users.appearance_theme`.
- Daftar theme dinamis dikirim ke frontend via shared prop `appearanceThemes`; form appearance (klasik & modern) merendernya dari daftar itu (fallback ke built-in `classic`/`modern` saat kosong).
- Contoh resmi: plugin `HelloWorld` mendaftarkan tema `hello` (lihat `plugins/HelloWorld/` + `docs/contributing.md`).

## Cakupan dan batasan

- Halaman dashboard yang memakai layout bersama dan POS mengikuti tema akun. Halaman publik dan sebelum login memakai preferensi guest; dokumen cetak mempertahankan format cetaknya.
- Migrasi domain selesai (Paket 1–9): dashboard, master data, stok, purchasing, keuangan, CRM & harga, F&B, POS, administrasi & laporan, settings, members, sales returns, cashier shifts, audit logs, dan profil semuanya punya halaman Modern khusus. Sisa yang tetap klasik by design: halaman publik/auth/setup/portal, dokumen cetak (ESC-POS/invoice), dan halaman Error.
- Halaman yang belum terdaftar di `modern_pages` memakai komponen bersama dengan lapisan kompatibilitas visual (`legacy.css`). Perubahan khusus halaman harus diperiksa pada kedua tema.
- Densitas tersedia sebagai preferensi akun (`comfortable`/`compact`) sejak 2026-12-19; mode compact menyetel `data-density="compact"` pada shell modern dan memperkecil jarak kartu/tabel via `modern.css` (scoped `.modern-theme[data-density='compact']`). Tema klasik tidak terpengaruh.
- Tema klasik tetap default; modern adalah opt-in dan dapat dikembalikan lewat tombol **Kembali ke klasik** atau dengan memilih tema Klasik lalu menyimpan.
- Dashboard tetap mengikuti konfigurasi `withoutSsr` yang sudah ada; pemilihan komponen tetap deterministik di server untuk initial response dan client navigation.

## Verifikasi

- `php artisan test --filter=AppearancePreferenceTest`
- `npm run typecheck`, `npm run lint`, `npm test`
- `npm run build` (client + SSR)
- Browser: pilih modern, refresh, buka halaman dashboard lain dan POS, ganti mode/warna/font, lalu kembali ke klasik.

## Status rollout

- Pilot (Paket 6, 2026-12-12) lulus seluruh matriks penerimaan; catatan verifikasi dan risiko: `.scratch/modern-theme/issues/02-verifikasi-risiko.md`.
- Inventaris halaman dan urutan migrasi per domain (POS = paket tersendiri): `.scratch/modern-theme/issues/01-inventaris-migrasi.md`.
- Paket 1–8 + POS selesai (2026-12-12). Paket 9 (Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2 = 30 halaman) selesai 2026-12-20; tiket & resolusi: `.scratch/modern-theme/issues/09-paket-9.md`.
- Tema klasik tetap default per akun; keputusan membuka tema modern untuk seluruh domain sudah dieksekusi lewat Paket 9, sehingga halaman yang belum masuk registry pun sudah tampil dalam shell modern via lapisan kompatibilitas.

## Migrasi domain 1 — master data (2026-12-12)

Domain 1 selesai: Categories, Customers, Suppliers, PricingRules, Modifiers, Access kini punya halaman Modern khusus (registry `config/appearance.php`), dengan halaman klasik sebagai fallback. PricingRules form bersama dibungkus `modern-legacy` via `PricingRuleEditor` (pola `ProductEditor`); `Form.tsx` dipindah ke `Components/PricingRules/PricingRuleForm.tsx`. Primitive Modern baru: `Select`, `Textarea`, `EmptyState`, `ConfirmDialog`; `DialogShell` mendapat ukuran `2xl`. Tes resolver diperluas ke 14 test.

## Migrasi domain 2 — stok (2026-12-12)

Domain 2 selesai: StockOpnames, StockTransfers, StockMutations, GoodsReceivings kini punya halaman Modern khusus (registry), dengan fallback klasik. Primitive Modern `DateInput` ditambahkan (kalender popover, mode date/datetime, token modern). Kontroler domain resolve via `Appearance::page()`; resolver test mencakup kedua domain.

## Migrasi domain 3 — purchasing (2026-12-12)

Domain 3 selesai: PurchaseOrders, SupplierReturns, Payables kini punya halaman Modern khusus (registry), dengan fallback klasik. Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–3. Primitive Modern `Card` kini mendukung `ref` (forwardRef) untuk kebutuhan print area.

## Migrasi domain 4 — keuangan (2026-12-12)

Domain 4 selesai: Receivables (Index + Show), Aging (Index), DiscountApprovals kini punya halaman Modern khusus (registry), dengan fallback klasik. Halaman Receivables Index mempertahankan tab list/aging dengan fetch JSON. Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–4.

## Migrasi domain 5 — CRM (2026-12-12)

Domain 5 selesai: CrmCampaigns, CrmReminders, CustomerSegments, CustomerVouchers kini punya halaman Modern khusus (registry), dengan fallback klasik. Form bersama (campaign/segment/voucher) di-migrasi penuh ke primitive Modern. Primitive baru: SearchInput modern, DateTimeInput (wrapper DateInput modern). Kontroler domain resolve via `Appearance::page()`; resolver test mencakup domain 1–5.

## Migrasi domain 6 — F&B (2026-12-12)

Domain 6 selesai: DineIn (Areas/Tables/Orders) dan Kitchen (Index/Stations) kini punya halaman Modern khusus (registry), dengan fallback klasik. Komponen bersama DineIn/Kitchen yang kompleks (FloorMap, BillDrawer, TableFormModal, TableFilters, OpenTableModal, StationTabs, TicketCard) dibungkus `modern-legacy`; shell, list, empty state, dialog, dan aksi dirender native Modern. Primitive baru: PromptDialog; `Field` + `required`. Kontroler domain resolve via `Appearance::page()`.

## Migrasi domain 7 — Users/Roles/Permissions (2026-12-12)

Domain 7 selesai: Users (Index/Create/Edit), Roles (Index), Permissions (Index) kini punya halaman Modern khusus (registry), dengan fallback klasik. Form Users Create/Edit digabung jadi komponen bersama `UserEditor`. Primitive baru: `Label`, `Fieldset` (modern). Kontroler Admin resolve via `Appearance::page()`.

## Migrasi domain 8 — Reports (2026-12-12)

Domain 8 selesai: Reports Sales, Profit, Insights kini punya halaman Modern khusus (registry), dengan fallback klasik. SummaryCard + Combobox modern baru; Insights (komposisi 11 komponen chart/tables) dibungkus `modern-legacy` — shell, header, filter toggle, dan summary dirender native Modern. Kontroler Reports resolve via `Appearance::page()`.

## Migrasi POS (2026-12-12)

POS selesai sebagai paket tersendiri. POSLayout sudah menukar ke modern `POSHeader` + shell `modern-theme modern-legacy`; `modern.css` punya seksi POS khusus (workspace, product grid, summary, checkout, mobile tabs). Index + History modern melalui layout tersebut. Halaman Print (invoice) kini theme-aware (`normalizeAppearance` + wrapper modern + data-m-mode/color/font) — sebelumnya bare tanpa layout.

## Kontrol densitas (2026-12-19)

Preferensi `appearance_density` (`comfortable` default, `compact` opt-in) ditambahkan mengikuti pola appearance: kolom additive di `users`, validasi `Rule::in(config('appearance.densities'))`, shared props `appearance.density`, dan stamp `data-appearance-density` di Blade bootstrap + `ThemeSwitcherContext`. Form tampilan (dialog modern) mendapat fieldset **Kepadatan** (Normal/Padat) dengan pratinjau yang ikut ter-stamp. Shell modern (dashboard + POS) menerima `data-density`; `modern.css` memperkecil padding main, header/body kartu (marker `m-card-header`/`m-card-body`), dan sel tabel saat compact. Klasik tidak terpengaruh. Verifikasi: `AppearancePreferenceTest` (persist + default), suite penuh, build, browser QA (pilih Padat → simpan → reload → `data-density=compact`).

## Rollout (Paket 8, 2026-12-12)

Paket 1–7 selesai: 65 halaman terdaftar di `config/appearance.php` (69 halaman modern; 3 `Form` bersama + 1 test di luar registry), 30 halaman klasik-only sebagai fallback (Settings 13, Members 5, SalesReturns 4, Profile 4, CashierShifts 2, AuditLogs 2). Default tema `classic` (opt-in, additive). Verifikasi penuh: suite Laravel 5360 assertions, typecheck/lint bersih, vitest 104, build client+SSR, browser QA desktop+mobile light/dark kedua tema. Rollback: preferensi additive + escape hatch `appearance_theme='classic'`. Backlog tersisa & keputusan pengguna: `.scratch/modern-theme/issues/03-rollout-readiness.md`.
