# Rencana Tema Modern Dikasir

**Status:** Paket 1–6 selesai dilaksanakan dan diverifikasi; tema klasik tetap default. Paket 7 (migrasi domain penuh) menunggu persetujuan prioritas domain dari pengguna.

## Tujuan dan batas

Menyediakan tema modern dengan sidebar floating, pengaturan warna dan font, serta light/dark mode, sambil mempertahankan frontend klasik dan memakai backend, route, otorisasi, dan aturan bisnis yang sama. Pengembangan dilakukan bertahap; halaman yang belum tersedia pada tema modern tetap dapat diakses melalui halaman klasik.

Komponen dan halaman klasik tidak diubah untuk menampung desain baru. Pengguna mengizinkan perubahan integrasi bersama, termasuk bootstrap Inertia, SSR, shared props, dan konfigurasi build. Tema tidak mengubah hasil transaksi, permission, atau perilaku stok.

## Scope of work

### Termasuk dalam keseluruhan program

1. Mekanisme pilihan frontend klasik/modern untuk setiap user, konsisten lintas perangkat.
2. Infrastruktur resolusi halaman, pengaturan tampilan, fallback, SSR, build, isolasi CSS dan pemulihan ke klasik.
3. Design system dan shell modern, termasuk floating sidebar, responsive navigation dan preset warna/font.
4. Migrasi seluruh area aplikasi **secara bertahap dan berdasarkan inventaris**: dashboard; master data; stok; purchasing; finance; CRM; laporan; settings; dine-in; kitchen; POS; serta halaman lain yang kemudian diputuskan masuk scope.
5. Pengujian perilaku, keamanan, responsivitas, aksesibilitas, performa, SSR, offline dan regresi klasik pada area yang tersentuh.
6. Dokumentasi pemeliharaan dan aturan arsitektur kedua tema.

### Rilis pilot yang direncanakan

- Pilihan tema dan mode per akun, preset warna dan font, serta pemulihan ke klasik.
- Shell modern dashboard dan dua halaman: `Dashboard/Index` serta `Dashboard/Products/Index`, termasuk state dan aksi yang sudah tersedia di kedua halaman klasik.
- Create/edit produk dan domain lain tetap memakai halaman klasik melalui fallback; setiap transisi harus bisa dipakai tanpa shell ganda.
- Tema klasik tetap default. Pilot merupakan sarana validasi, bukan klaim bahwa seluruh aplikasi sudah bertema modern.

### Di luar pilot

- Membangun ulang semua halaman aplikasi dan POS; mengubah aturan bisnis, route bisnis, desain database transaksi atau permission; theme marketplace/plugin; editor CSS bebas; custom logo atau brand per outlet; pembelian font; migrasi massal desain publik/marketing; penghapusan klasik.
- Densitas sebagai kontrol user belum dijanjikan; pertimbangkan setelah kebutuhan pengguna dan dampak tabel diuji.
- Integrasi peralatan fisik dan alur pembayaran diverifikasi saat domain POS dimigrasikan, bukan diklaim selesai pada pilot.

### Batas keberhasilan program

Pilot selesai ketika matriks pilot lulus dan tampilannya diterima. Program migrasi keseluruhan selesai hanya setelah seluruh area yang disepakati dalam inventaris mempunyai cakupan alur, tes, dokumentasi dan keputusan eksplisit tentang default serta nasib tema klasik. Belum ada tanggal atau estimasi tetap.

## Keputusan yang masih terbuka

1. **Disepakati:** preferensi disimpan per pengguna dan mengikuti akun. Warna brand toko merupakan keputusan dan fitur terpisah.
2. **Disepakati:** integrasi bersama boleh diubah; komponen dan tampilan klasik tetap terjaga.
3. **Asumsi rencana:** opt-in, dashboard dan daftar produk sebagai proof of concept; klasik tetap default. Perubahan default memerlukan keputusan tersendiri.
4. **Perlu validasi visual:** arah desain serta preset warna dan font ditentukan melalui proof of concept. Warna bebas dan override per outlet berada di luar proof of concept.

## Arsitektur yang diusulkan

- Tambahkan `resources/js/Themes/Modern/` untuk layout, halaman, komponen, token, dan style tema modern. Struktur rinci ditetapkan setelah spike resolver.
- Controller tetap mengembalikan nama halaman Inertia yang sama. Resolver memilih implementasi modern untuk halaman yang tersedia dan klasik untuk halaman lainnya. Perpindahan tema harus memuat ulang halaman agar komponen yang sedang aktif ikut berganti.
- Tentukan tema berdasarkan data yang tersedia pada *initial page* di browser dan server. Resolver Inertia saat ini menerima nama komponen; buktikan mekanisme pemilihan per request dan client navigation melalui spike sebelum menjadikannya kontrak. Jangan simpan tema per request sebagai state global SSR yang dapat bocor antar pengguna.
- Fallback merender halaman klasik dengan layout klasik lengkap, tanpa shell ganda. Halaman publik, auth, setup, POS, dan print tetap klasik sampai cakupannya diputuskan secara eksplisit.
- Isolasi style modern dengan namespace atau scope yang jelas; hindari aturan global dan perubahan token yang mengubah klasik. Pastikan style lama yang tetap dimuat tidak mengubah visual modern secara tak sengaja. Uji perpindahan tema dan navigasi dengan CSS yang sudah termuat.
- Format, i18n, permission dan utilitas domain dapat dipakai bersama setelah dependensinya diperiksa. UI, layout, dan komposisi halaman dimiliki masing-masing tema. Tidak menyalin logika bisnis atau mengubah validasi backend.
- Server adalah sumber kebenaran preferensi pengguna. Gunakan kontrak tervalidasi dengan default dan fallback untuk nilai lama/tidak dikenal; terapkan pada SSR dan initial render. Jangan gunakan cache browser untuk override preferensi akun; bila cache visual diperlukan, kunci per user dan uji logout, pergantian akun dan sesi kedaluwarsa.

### Alur data dan tanggung jawab

```text
User mengubah tampilan
  -> route terautentikasi -> FormRequest -> operasi simpan user sendiri
  -> redirect -> full document navigation
  -> shared props + identitas halaman untuk request tersebut
  -> SSR dan resolver browser memilih halaman yang sama
  -> halaman modern tersedia? modern + layout modern : klasik + layout klasik
```

| Bagian | Tanggung jawab | Kontrak |
| --- | --- | --- |
| Backend preferensi | Menyimpan pilihan milik user saat ini, memvalidasi preset, menyediakan default | Tidak menerima pemilik dari input; data tidak memengaruhi domain bisnis |
| Penentu identitas halaman | Memilih identitas yang dapat di-resolve per request dan memeriksa daftar halaman | Nama logis dan fallback stabil; tidak ada state user global pada SSR |
| Integrasi Inertia client/SSR | Memuat halaman yang dipilih dan menyelaraskan render awal | Client dan SSR mengonsumsi keputusan yang identik; import rusak terlihat sebagai error |
| Tema modern | Layout, halaman, primitive, tokens dan interaksi sendiri | Data/route kompatibel dengan backend; style terisolasi dari klasik |
| Tema klasik | Layout dan halaman yang ada; fallback | Tampilan, alur dan komponen klasik tetap utuh |
| Utilitas bersama | Formatting, i18n, authorization, HTTP atau logika tanpa tampilan | Dipakai hanya setelah diverifikasi tidak terikat implementasi tema |

Nama route dan payload bisnis tetap sama. UI permission adalah petunjuk tampilan; otorisasi server tetap sumber kebenaran. Respons dengan preferensi user harus diperlakukan sebagai data privat.

### Struktur folder yang direncanakan

Nama file berikut merupakan rancangan, bukan klaim file sudah tersedia. Spike dapat mengganti penempatan integrasi jika sifat resolver Inertia menuntutnya, tanpa mengubah batas kepemilikan.

```text
app/
├── Actions/Appearance/UpdateAppearanceAction.php     # simpan pilihan user
├── Data/Appearance/                                  # hanya jika DTO diperlukan
├── Http/Controllers/Apps/AppearanceController.php    # endpoint pengaturan
├── Http/Requests/Appearance/UpdateAppearanceRequest.php
├── Models/User.php                                   # relasi/cast jika diperlukan
└── Support/Inertia/                                  # integrasi pilihan & shared props
database/migrations/                                  # migration additive preferensi
resources/js/
├── app.tsx, ssr.tsx                                  # integrasi bersama
├── Pages/, Components/, Layouts/                    # tema klasik yang ada
├── Themes/
│   ├── appearance.ts                                 # tipe & default bersama frontend
│   ├── resolvePage.ts                                # jika hasil spike memerlukannya
│   └── Modern/
│       ├── Layouts/DashboardLayout.tsx
│       ├── Pages/Dashboard/Index.tsx
│       ├── Pages/Dashboard/Products/Index.tsx
│       ├── Components/App/                           # sidebar, navbar, pengaturan
│       ├── Components/UI/                            # primitive modern
│       ├── Components/Products/                      # komposisi domain jika perlu
│       └── styles/                                   # scope, token, preset & font
├── Services/, Utils/, i18n/                          # berbagi bila bebas tampilan
└── ...                                               # frontend klasik lainnya
tests/Feature/Appearance/                             # auth, validasi, props, persistensi
resources/js/Themes/**/*.test.{ts,tsx}                # resolver dan interaksi modern
docs/adr/                                             # keputusan tema setelah disepakati
docs/features/                                        # panduan user/pengembang
```

Jangan membuat semua direktori atau abstraksi kosong di awal. Hindari dependensi dari komponen klasik ke modern dan hindari impor primitive klasik sebagai fondasi visual modern. Aksi simpan dapat diletakkan sesuai pola aktual repo, bukan dipaksakan jika spike menunjukkan penempatan lebih tepat.

### Siklus preferensi dan fallback

1. User yang sudah login memperoleh preferensi miliknya dari server; field tidak tersedia atau nilai yang tidak dikenali menghasilkan default yang terdokumentasi.
2. Pengaturan menampilkan nilai efektif, status penyimpanan, kesalahan validasi dan cara kembali ke klasik. Server memperbarui akun autentikasi sendiri dalam transaksi bila diperlukan.
3. Setelah berhasil, browser melakukan navigasi penuh; ketika simpan gagal, pilihan efektif sebelumnya tetap berlaku dan user melihat pesan kegagalan.
4. Perpindahan ke fallback klasik tidak menghapus pilihan modern. Harus tersedia jalan kembali ke pengaturan dari klasik dan modern: tentukan titik integrasi bersama yang dapat diakses bahkan ketika halaman pilot belum tersedia, tanpa mengubah komponen klasik.
5. Saat logout, user lain atau guest memakai data server masing-masing. Simulasi respons stale dan tab lain untuk memastikan perubahan tidak menimpa user yang berbeda.

## Kontrak dan keputusan teknis

### Resolusi halaman

- Inventarisasi bagaimana Inertia memilih komponen pada initial visit, navigasi dan SSR. `app.tsx` dan `ssr.tsx` saat ini memakai resolver berbasis nama, sedangkan halaman seperti dashboard dan produk menetapkan `Index.layout` sendiri. Tidak cukup hanya membungkus halaman klasik dengan layout baru.
- Spike harus membandingkan setidaknya identitas komponen bertema yang disediakan server dengan mekanisme resolver lain yang didukung implementasi saat ini. Solusi terpilih harus memakai identitas deterministik pada setiap respons, termasuk partial reload dan redirect, tidak mengandalkan state global yang berubah antar request SSR.
- Registry atau manifest menyatakan halaman modern yang tersedia. Jika tidak ada, resolusi memilih komponen klasik beserta layout aslinya. Kesalahan import/build pada halaman modern yang terdaftar tidak boleh disembunyikan sebagai fallback sukses.
- Perubahan tema disimpan terlebih dahulu, kemudian dilakukan full document navigation agar bundle, style, SSR dan layout konsisten. Uji kunjungan balik, refresh, history, redirect validasi dan navigasi ke halaman fallback. Tentukan perlindungan terhadap kehilangan input yang belum disimpan pada UI pemilih tema.
- Tes integrasi Inertia yang mengasumsikan nama halaman klasik harus diperiksa: jangan mengubah kontrak route atau menghilangkan cakupan tes demi nama komponen baru.

### Preferensi dan keamanan

- Usulan nilai: `theme` (`classic`/`modern`), `mode` (`light`/`dark`/`system`), `color` dan `font` dari daftar preset. Density dapat ditambahkan setelah diperlukan; jangan menyimpan pilihan yang belum diimplementasikan.
- Simpan pada record yang terikat ke user terautentikasi melalui migration Laravel yang kompatibel dengan SQLite dan MySQL. Tentukan bentuk kolom setelah memeriksa pola proyek; jangan mengikat preferensi ke outlet atau data transaksi.
- Tambahkan FormRequest, action/servis seperlunya dan route yang hanya memperbarui user saat ini. Allowlist setiap nilai; nilai hilang atau tidak valid dari data lama menghasilkan default aman. Guest, setup dan halaman publik menggunakan default klasik.
- Expose hanya preferensi yang dibutuhkan dalam shared props. Jangan percaya user ID dari payload; pastikan response tidak di-cache bersama antar akun. Verifikasi tidak ada data preferensi akun lain pada perangkat bersama.
- Penanganan transisi dari `localStorage.darkMode` harus eksplisit: tentukan aturan migrasi satu kali yang tidak membocorkan preferensi antar pengguna, serta perilaku fallback klasik dan mode sistem. Jangan menghapus preferensi yang tersimpan secara diam-diam.

### Style dan design system

- Tema modern mempunyai namespace CSS dan token semantik sendiri untuk surface, teks, border, focus, warna aksi dan status. Hindari mengubah warna Tailwind global klasik. Uji efek urutan CSS saat kedua bundle pernah dimuat di sesi yang sama.
- Buat primitive baru untuk kebutuhan nyata proof of concept: button, field, table, dialog, badge dan layout. Dukungan keyboard, label, focus ring, reduced motion dan kontras adalah bagian kontraknya.
- Font dipilih dari daftar terbatas, memakai fallback lokal/sistem dan strategi loading yang diuji; aplikasi harus tetap dapat digunakan ketika font eksternal gagal atau perangkat offline. Jangan asumsikan font tersedia di printer.
- Definisikan anggaran awal untuk ukuran bundle dan waktu muat berdasarkan baseline sebelum perubahan; evaluasi build output serta hindari memuat seluruh halaman modern di kunjungan klasik.

## Paket pekerjaan dan dependensi

| Paket | Hasil yang dapat diverifikasi | Bergantung pada |
| --- | --- | --- |
| 1. Baseline dan spike | Matriks klasik, eksperimen resolver SSR/client, keputusan CSS isolation | Keputusan pengguna |
| 2. Kontrak preferensi | Migration, validasi, update user sendiri, defaults, shared props, tes | Paket 1 |
| 3. Runtime tema | Registry, resolusi dan fallback, switch, SSR/client, tes lintas akun | Paket 1–2 |
| 4. Fondasi visual | Token, preset dan primitive modern terisolasi, tes aksesibilitas | Paket 1–3 |
| 5. Shell dan pilot | Sidebar/navbar modern, dashboard dan daftar produk; fallback berfungsi | Paket 3–4 |
| 6. Review dan rollout | Browser QA, dokumentasi, keputusan visual dan backlog per domain | Paket 5 |
| 7. Migrasi domain | Alur lengkap tiap domain, termasuk POS dalam paket tersendiri | Paket 6 |

Setiap paket dikerjakan test-first pada seam yang disepakati. Pisahkan tiket menurut hasil yang bisa diverifikasi setelah desain disetujui. Tidak ada estimasi durasi sebelum spike dan inventarisasi selesai.

### Tata cara pelaksanaan per paket

**Paket 1 — baseline dan spike**

1. Daftar route dan nama halaman Inertia yang aktual; kelompokkan dashboard, POS, public, auth, setup dan print. Identifikasi halaman dengan layout sendiri dan data/aksi yang digunakan pilot.
2. Catat screenshot dan alur klasik: dashboard, daftar produk, navigasi mobile, dark mode, otorisasi terbatas dan fallback. Catat ukuran build dan kondisi SSR/service worker sebelum perubahan.
3. Buat eksperimen minimum untuk dua alternatif pemilihan komponen; uji initial response, navigasi internal, partial reload, SSR dan dua akun dalam proses SSR yang sama. Uji bagaimana Inertia assertions dan error import berperilaku.
4. Uji gaya terisolasi ketika CSS klasik dan modern hadir bersama; dokumentasikan hasil dan pilihan resolver. Selesaikan konflik dengan ADR 0004 sebagai keputusan eksplisit.
5. **Selesai jika:** keputusan resolver dan strategi CSS dibuktikan melalui eksperimen, konsekuensi build dan tes diketahui, serta rancangan titik pengaturan yang dapat diakses dari klasik dan modern jelas.

**Paket 2 — preferensi user**

1. Tulis tes Laravel untuk default, user terautentikasi, penyimpanan lintas sesi, input tidak valid, user lain dan guest.
2. Tambahkan migration additive, cast/akses preferensi, default, FormRequest, operasi simpan dan route sesuai arsitektur repo. Pilih mekanisme penyimpanan setelah memeriksa konvensi aktual dan perilaku SQLite/MySQL.
3. Bagikan hanya nilai yang dibutuhkan ke Inertia; tentukan payload dan respons validasi. Periksa aturan cache, session, CSRF, perubahan akun dan migrasi `localStorage.darkMode`.
4. **Selesai jika:** pengaturan hanya mengubah user yang login, nilai lama aman, tes lulus pada SQLite dan persistensi berfungsi lintas sesi.

**Paket 3 — runtime tema**

1. Tulis tes kontrak berdasarkan hasil spike untuk dua tema, halaman modern terdaftar, fallback, error import dan identitas client/SSR.
2. Implementasikan manifest/resolver dan integrasi bootstrap client serta SSR. Pastikan initial visit, navigasi, back/forward, redirect, partial reload dan refresh menghasilkan halaman/layout yang sesuai.
3. Sediakan pilihan tema pada titik integrasi bersama yang dapat dijangkau dari klasik maupun modern, termasuk jalur pemulihan ketika modern gagal. Jangan mengubah komponen klasik; buktikan pendekatan ini pada spike.
4. Simpan pilihan lalu lakukan full navigation; tangani loading, kegagalan simpan dan input belum tersimpan. Pastikan fallback tidak mengubah pilihan user.
5. **Selesai jika:** SSR/client konsisten, dua akun terisolasi, fallback tidak menggandakan shell dan klasik tidak mengalami regresi.

**Paket 4 — sistem visual**

1. Tentukan referensi visual pilot: hierarchy, warna, sidebar, spacing, tipografi dan state komponen. Pilih preset setelah review visual.
2. Implementasikan namespace, token semantik, preset light/dark, font dan primitive yang diperlukan halaman pilot. Buat dokumentasi pemakaian dan contoh state kosong, disabled, error, focus dan loading.
3. Periksa aksesibilitas keyboard, label, kontras, reduced motion, zoom dan font fallback. Pastikan CSS tidak mengubah klasik, termasuk ketika kedua stylesheet pernah dimuat.
4. **Selesai jika:** komponen pilot memakai token modern secara konsisten, style terisolasi, aksesibilitas dasar dan build lolos.

**Paket 5 — shell dan dua halaman pilot**

1. Bangun sidebar floating, versi ringkas, drawer mobile dan navbar. Tiru kemampuan navigasi lama: menu berbasis permission, active state, outlet/shift, notifikasi, bahasa, profil dan akses pengaturan tampilan.
2. Bangun dashboard dari props aktual dan daftar produk dari kontrak existing: data, filter, pencarian, pagination, tampilan yang diperlukan, selection dan aksi sesuai permission.
3. Periksa rute create/edit/print/import/export/delete yang ada. Gunakan route dan validasi yang sama; jika menuju halaman klasik, uji perpindahan penuh serta kembali ke modern.
4. Uji layar dengan data panjang, kosong, loading dan error; desktop, tablet dan mobile; terang/gelap, ID/EN, touch, keyboard serta permission terbatas.
5. **Selesai jika:** semua kemampuan yang ada pada kedua halaman pilot tetap tersedia, fallback dan pengaturan bekerja, dan QA browser tidak menemukan regresi kritis.

**Paket 6 — evaluasi dan kesiapan rollout**

1. Bandingkan baseline dan pilot bersama pengguna; catat perubahan visual dan masalah UX sebagai pekerjaan yang dapat diuji.
2. Perbarui dokumentasi user/developer, ADR, arsitektur test dan petunjuk pemulihan. Jalankan tes fokus lalu rangkaian pemeriksaan yang relevan.
3. Buat inventaris lengkap halaman dan alur, urutkan migrasi, serta tentukan dependensi dan kriteria tiap domain.
4. **Selesai jika:** pilot disetujui secara visual, catatan verifikasi dan risiko tersedia, serta backlog lanjutan disetujui; tidak ada perubahan default otomatis.

**Paket 7 — migrasi lanjutan**

1. Prioritaskan alur berdasarkan penggunaan dan risiko; kerjakan satu alur lengkap sampai form, detail, aksi dan error selesai.
2. Untuk setiap domain, cocokkan data/permission/route terhadap implementasi klasik, tambah tes pada perilaku yang berisiko dan lakukan QA lintas tema.
3. Migrasikan POS sebagai proyek terpisah setelah desain dan scope disepakati; verifikasi perangkat, offline, pembayaran dan stok dengan fixture serta checklist yang relevan.
4. **Selesai jika:** inventaris scope yang disepakati lengkap, tidak ada fallback yang tidak disengaja, semua pemeriksaan relevan lulus, dan strategi klasik/default telah diputuskan.

### Inventaris domain untuk perencanaan lanjutan

| Kelompok | Alur yang harus diinventarisasi sebelum membuat tiket migrasi |
| --- | --- |
| Dashboard dan master data | Dashboard, produk, kategori, customer, supplier, user, role dan permission |
| Operasi outlet dan stok | Outlet, warehouse, stock mutation, stock opname, transfer, batch dan unit |
| Pembelian dan keuangan | PO, penerimaan barang, retur supplier, payable, receivable dan aging |
| Promo dan CRM | Pricing, price list, loyalty, voucher, member, segment, campaign dan reminder |
| Operasi F&B | Area/meja, dine order, session/bill, modifier, station dan kitchen board |
| POS dan dokumen | Shift, cart, checkout, transaksi, retur, struk, printer, offline dan public invoice |
| Administrasi dan laporan | Pengaturan, payment, WhatsApp, audit, laporan, grafik, export dan profil |
| Publik dan onboarding | Login/register, setup, portal dan situs publik: putuskan secara eksplisit apakah masuk tema modern |

Inventaris ini adalah daftar awal area produk, bukan pernyataan bahwa setiap item memiliki halaman tersendiri. Periksa route, permission dan dependensi aktual sebelum estimasi atau pemecahan tiket.

## Urutan implementasi

### 0. Sepakati desain dan ADR

- Catat keputusan pengguna dan validasi asumsi cakupan pilot serta arah visual sebelum menjadikan tema modern default.
- Revisi atau lengkapi ADR 0004: aturan satu kumpulan primitive dan warna saat ini tidak mencakup dua sistem UI. Pertahankan kontrak aksesibilitas, locale dan format bersama.
- Definisikan acceptance criteria visual dan operasional sebelum implementasi; catat keputusan permanen dalam ADR jika trade-off disepakati.

### 1. Spike resolusi tema dan isolasi

- Buat percobaan kecil untuk initial request, navigasi Inertia, perubahan tema, SSR dan fallback halaman. Uji dua user bertema berbeda berturut-turut dalam proses SSR yang sama.
- Pastikan CSS, font, state dark mode, dan layout tidak saling mencemari. Uji logout/login, refresh dan halaman yang belum dimigrasikan.
- Pilih desain resolver berdasarkan hasil, dokumentasikan pembatasannya, dan buang kode eksperimen yang tidak diperlukan. Jangan mengubah halaman klasik.

### 2. Fondasi dan preferensi

- Bangun resolver yang dipilih, registry halaman, validasi preferensi serta default/fallback. Simpan preferensi per pengguna di server.
- Implementasikan token semantik dan preset yang lengkap untuk light/dark; periksa kontras teks, kontrol, state disabled, hover dan fokus. Muat font secara terbatas dengan fallback sistem.
- Tulis tes perilaku untuk pemilihan, fallback, isolasi preferensi dan konsistensi SSR/client. Perbarui tipe props, i18n Indonesia/Inggris dan dokumentasi yang terkait.

### 3. Shell dan proof of concept

- Buat sidebar floating desktop, sidebar ringkas, drawer mobile, navbar dan pengaturan tampilan dalam tema modern. Jaga navigasi berbasis permission, outlet switcher, shift aktif, notifikasi, keyboard dan focus management.
- Bangun dashboard dan daftar produk modern dengan data dan route yang sama. Fallback tetap bekerja untuk halaman create/edit dan modul lain yang belum dimigrasikan.
- Verifikasi browser nyata untuk desktop, tablet dan mobile; light/dark, bahasa ID/EN, state kosong, loading, error, zoom dan keyboard. Periksa alur user dengan permission terbatas.

### 4. Evaluasi dan migrasi per domain

- Evaluasi proof of concept bersama pengguna sebelum memperluas cakupan. Buat inventaris halaman, urutan domain, kriteria selesai dan kepemilikan kontrak.
- Migrasikan satu alur lengkap per domain, termasuk daftar, form, detail, state/error, dan permission. Jangan anggap satu halaman daftar berarti domain selesai.
- POS direncanakan sebagai tahap tersendiri: jaga shift, cart, pricing, modifier, offline sync, pembayaran, cetak dan touch target. Uji alur transaksi dan kondisi offline sebelum dinyatakan siap.
- Pertahankan fallback dan kemampuan kembali ke klasik selama migrasi. Tetapkan kriteria dan keputusan terpisah sebelum tema modern dijadikan default.

## Verifikasi dan selesai

- Jalankan tes fokus berdasarkan seam yang berubah, `npm run typecheck`, `npm run lint`, `npm test`, dan build client + SSR. Jalankan tes Laravel yang relevan untuk preferensi, otorisasi dan props; jalankan suite yang diwajibkan repo sebelum integrasi.
- Uji di browser nyata: perubahan tema, refresh, dua akun, SSR, fallback, navigasi, responsivitas, light/dark, locale, akses keyboard dan isolasi CSS. Bandingkan halaman klasik sebelum/sesudah.
- Untuk POS, tambahkan pengujian perilaku yang membuktikan alur pembayaran dan offline yang tersentuh; gunakan checklist manual untuk printer/perangkat yang tidak tercakup otomatis.
- Selesai bila acceptance criteria fase terpenuhi, pemeriksaan lulus, fallback dan rollback terdokumentasi, dan pengguna menyetujui arah visual. Tidak ada commit atau push tanpa instruksi pengguna.

### Matriks penerimaan pilot

| Skenario | Hasil yang diharapkan |
| --- | --- |
| Pengguna baru / guest | Default klasik; halaman publik dan setup tetap berjalan |
| Pilih modern lalu refresh / login perangkat lain | Preferensi user yang sama dimuat dari server dan halaman pilot tampil modern |
| Dua akun pada satu perangkat / proses SSR | Masing-masing menerima tema sendiri tanpa kebocoran atau flash tema akun lain |
| Navigasi ke halaman yang belum dimigrasi | Halaman klasik lengkap muncul sekali, tetap berfungsi, kembali ke pilot menampilkan modern |
| Modern kembali ke klasik | Layout dan styling klasik kembali, termasuk setelah reload dan navigasi |
| Mode sistem berubah | Mode modern mengikuti preferensi sistem, sementara pilihan eksplisit tidak berubah |
| User tanpa permission | Menu dan aksi tetap tersembunyi; akses langsung tetap ditolak backend |
| Preset warna dan font | Teks dan kontrol terbaca di light/dark; fallback font berfungsi ketika font gagal dimuat |
| Mobile dan keyboard | Drawer dapat dibuka/ditutup, fokus dikelola, menu dan konten dapat digunakan tanpa mouse |
| SSR tidak tersedia | Fallback client tetap memilih tema yang benar tanpa halaman kosong |

### Rollback dan operasional

- Sediakan pengaturan kembali ke klasik yang tetap dapat diakses ketika tema modern aktif; jika halaman modern bermasalah, sediakan jalur pemulihan server yang terdokumentasi.
- Rilis pilot sebagai opt-in. Rollback aplikasi menggunakan mekanisme deployment proyek yang berlaku; migrasi preferensi bersifat additive dan default aman. Jangan menghapus data preferensi atau melakukan rollback database destruktif tanpa instruksi.
- Catat versi bundle saat memeriksa service worker dan cache; uji setelah deployment baru agar browser tidak mempertahankan kombinasi asset lama dan resolver baru.

---

## Status Pelaksanaan & Evaluasi Pilot (Paket 1–6)

### Ringkasan cakupan terpasang

- **Paket 1–3 (Fondasi, preferensi, runtime):** kolom preferensi additive di `users` (`appearance_theme`, `appearance_mode`, `appearance_color`, `appearance_font`), validasi `UpdateAppearanceRequest`, aksi `UpdateAppearanceAction`, `AppearanceController` (`GET /dashboard/appearance`, `PUT /dashboard/appearance`, `PATCH /dashboard/appearance/mode`), shared props `appearance`, dan resolver halaman deterministik `App\Support\Appearance\Appearance::page()` yang selaras di `app.tsx`, `ssr.tsx`, dan `app.blade.php`.
- **Paket 4–5 (Sistem visual, shell, pilot + kompatibilitas account-wide):** token terisolasi di `Themes/Modern/styles/modern.css` + lapisan kompatibilitas `.modern-legacy` di `legacy.css`, primitive modern terpisah (`Themes/Modern/Components/UI/*`), shell modern (`SidebarNav`, `Topbar`, `MobileDrawer`, `POSHeader`, `AccountMenu`, `NotificationMenu`, `AppearanceDialog`, `AppearanceForm`), serta tiga halaman terdaftar di `config/appearance.php`: `Dashboard/Index`, `Dashboard/Products/Index`, dan `Settings/Appearance`. `Layouts/DashboardLayout` dan `Layouts/POSLayout` menerapkan tema modern pada seluruh area dashboard & POS milik akun yang memilih `modern`.

### Catatan Audit Visual, Paritas & UX (Paket 5–6)

Audit kode dan pemeriksaan browser nyata (desktop 1440px & mobile 390px, mode light & dark, halaman pilot, halaman `modern-legacy`, dan POS) menemukan dan menyelesaikan hal berikut:

| Temuan | Dampak | Perbaikan & verifikasi |
| --- | --- | --- |
| `POSLayout` mempertahankan `bg-slate-50 dark:bg-slate-950` saat `modern` aktif | Latar gelap POS jatuh ke `slate-950` (`rgb(2, 6, 23)`) alih-alih `--m-page` (`rgb(11, 16, 32)`) | Hapus kelas latar klasik saat `modern` aktif, map `.dark:bg-slate-950` di `legacy.css`, dan selaraskan gaya `Toaster` POS dengan `var(--m-*)`. |
| Tinggi `POSHeader` (`min-h-16` + `mt-2` = 72px) melebihi alokasi `4rem` pada `Transactions/Index` | Overflow vertikal 8px pada layar POS desktop (908px vs 900px) dan mobile (852px vs 844px) | Set tinggi header POS modern menjadi `h-14` (`3.5rem` + `mt-2` = `4rem` pas). |
| `DashboardLayout`, `MobileDrawer`, dan `DialogShell` membaca `appearance.mode` statis, tidak mengikuti toggle `useTheme()` | Toggle mode cepat tidak langsung membarui `data-m-mode` pada halaman aktif | Baca `useTheme()?.mode` secara konsisten dan sediakan toggle mode cepat di `Topbar` → `AccountMenu`. |
| Aturan `:focus-within` di bagian bawah `modern.css` menimpa `:has(:focus-visible)` | Klik mouse pada item sidebar mengunci rail tetap melebar | Pindahkan fallback `:focus-within` hanya ke `@supports not selector(:has(*))` dan rapikan kelas `.modern-sidebar-heading` / `.modern-sidebar-footer`. |
| Checkbox modern (`Checkbox.tsx`) & badge notifikasi (`NotificationMenu.tsx`) | Checkbox tampak putih terang pada mode gelap akibat reset `@tailwindcss/forms`; badge memakai kelas statis | Tambah `bg-[var(--m-surface-solid)]` pada `Checkbox.tsx` dan `bg-[var(--m-danger)]` pada badge notifikasi. |
| Paritas `Dashboard/Index` & `Products/Index` + `Pagination` | Tour terpandu tidak menemukan target `data-tour`; area chart terlalu pekat; pencarian produk tidak membaca `?search=`; aksi kartu produk hanya muncul saat hover (sulit di layar sentuh); `Pagination` belum memiliki pemilih `per_page` & ringkasan halaman | Tambah atribut `data-tour`, alpha gradient chart, sinkronisasi `?search=`, tombol Edit/Delete mobile pada `ProductCard`, indikator profit/SKU/barcode, reset input import + toast `onSuccess`, serta `per_page` selector & ringkasan halaman di `Pagination`. |
| Proteksi pilihan belum disimpan di `AppearanceForm` | User bisa bingung membedakan pratinjau lokal vs nilai tersimpan | Tambah status `appearance.unsavedChanges` dan tombol `Reset` saat state berubah. |
| Batas arsitektur dua tema di `architecture.test.ts` | Potensi impor silang antar tema klasik dan modern | Tambah tes arsitektur untuk melarang impor `Pages/`/`Components/` ke `@/Themes/Modern/` dan impor `Themes/Modern/` ke primitive visual klasik, plus tes isolasi multi-akun berurutan di `AppearancePreferenceTest`. |

### Risiko yang tersisa untuk Paket 7

1. Halaman yang belum terdaftar di `config/appearance.php` masih mengandalkan `legacy.css` (`.modern-legacy`); kelas utilitas khusus seperti gradien statis atau warna hardcoded di modul spesifik (mis. `Reports/Insights`, `DineIn/Tables`, `Kitchen`) tetap memerlukan migrasi bertahap dan QA state penuh per domain.
2. Beberapa halaman formulir dan detail kompleks belum memiliki halaman dedicated di `Themes/Modern/Pages/`; perpindahan default dari `classic` ke `modern` tetap ditahan sampai domain prioritas (terutama POS dan transaksi operasional harian) dimigrasi penuh dan disetujui.

---

## Inventaris Lengkap Domain dan Urutan Migrasi (Paket 6 → Paket 7)

Berikut inventaris halaman Inertia aktual (`Inertia::render`) sebagai backlog berurutan untuk Paket 7. Setiap domain dianggap selesai jika seluruh alur (daftar, create/edit/detail, filter/pagination, dialog konfirmasi, error validasi, permission terbatas, mobile/desktop, light/dark, ID/EN) tersedia di `Themes/Modern/Pages/`, terdaftar di `config/appearance.php`, dan lulus tes fokus + QA browser.

| Urutan | Kelompok domain | Halaman aktual (`resources/js/Pages/...`) | Dependensi & risiko utama | Kriteria selesai |
| --- | --- | --- | --- | --- |
| **Sudah (Pilot)** | Shell & Pilot | `Dashboard/Index`, `Dashboard/Products/Index`, `Settings/Appearance` | Kontrak shared props `appearance`, `legacy.css`, `ThemeSwitcherContext` | Terdaftar di `modern_pages`, tour & pagination paritas penuh, tes + QA browser hijau |
| **1** | Master Data Inti & Akses | `Dashboard/Products/{Create,Edit}`, `Dashboard/Categories/{Index,Create,Edit}`, `Dashboard/Customers/{Index,Create,Edit,Show}`, `Dashboard/Suppliers/Index`, `Dashboard/Users/{Index,Create,Edit}`, `Dashboard/Roles/Index`, `Dashboard/Permissions/Index`, `Dashboard/Access` | Primitive form modern (`Textarea`, `Combobox`, `DateInput`, `Switch`, `Repeater`) belum dibuat di `Themes/Modern/Components/UI/`; halaman `Products/{Create,Edit}` sangat kompleks (multi-unit, komposit, modifier) | Primitive form modern tersedia & teruji; CRUD produk, kategori, pelanggan, supplier, dan RBAC berfungsi di kedua tema |
| **2** | Operasi Outlet & Stok | `Dashboard/Settings/{Outlets/Index,Warehouses,Units}`, `Dashboard/StockMutations/Index`, `Dashboard/StockOpnames/{Index,Create,Show}`, `Dashboard/StockTransfers/{Index,Create,Show}` | Ketergantungan outlet switcher & konfirmasi finalisasi opname/transfer; kartu mobile list (Fase 7) harus dipertahankan | Alur opname/transfer/mutasi teruji tanpa regresi kunci stok atau shell ganda |
| **3** | Pembelian & Keuangan | `Dashboard/PurchaseOrders/{Index,Create,Show}`, `Dashboard/GoodsReceivings/{Index,Create,Show}`, `Dashboard/SupplierReturns/{Index,Create,Show}`, `Dashboard/Payables/{Index,Show}`, `Dashboard/Receivables/{Index,Show}`, `Dashboard/Aging/Index` | Alur multi-step penerimaan barang & pelunasan bertahap; blok print pada `Payables/Show` & `Receivables/Show` tidak boleh tercemar CSS modern | Kartu mobile list, pembayaran cicilan, dan area cetak tetap akurat di light/dark |
| **4** | Promo, Harga & CRM | `Dashboard/PricingRules/{Index,Create,Edit}`, `Dashboard/Settings/{PriceLists,PriceListItems,Loyalty}`, `Dashboard/Members/{Index,Create,Edit,Show}`, `Dashboard/CustomerVouchers/{Index,Create,Edit}`, `Dashboard/CustomerSegments/{Index,Create,Edit,Show}`, `Dashboard/CrmCampaigns/{Index,Create,Edit,Show}`, `Dashboard/CrmReminders/Index` | Preview aturan harga dinamis, builder segmen, dan integrasi status WhatsApp CRM | Semua rule builder, preview, dan aksi CRM berjalan tanpa perubahan payload |
| **5** | Administrasi, Laporan & Profil | `Dashboard/Reports/{Sales,Profit,Insights}`, `Dashboard/AuditLogs/{Index,Show}`, `Dashboard/Settings/{Store,Target,Payment,Printer,Whatsapp,BankAccounts,BankAccountForm}`, `Profile/Edit` | Chart kompleks pada `Reports/Insights` + `SummaryCard` khusus laporan; pengaturan sensitif (`step_up` middleware) & QR pairing WhatsApp | Grafik responsif di dark/light, `SummaryCard` modern konsisten, pengaturan printer/payment/WA berfungsi |
| **6** | Operasi F&B (Dine-in & Kitchen) | `Dashboard/Modifiers/Index`, `Dashboard/DineIn/{Areas/Index,Tables/Index,Orders/Index}`, `Dashboard/Kitchen/{Index,Stations/Index}` | Peta meja SVG (`DineIn/Tables`), polling status & board kitchen real-time, dialog split/settle bill | Drag/posisi meja SVG, accept/reject order, dan update status tiket dapur bebas regresi |
| **7** | POS, Shift & Dokumen (Proyek Terpisah) | `Dashboard/Transactions/{Index,History,Print}`, `Dashboard/CashierShifts/{Index,Show}`, `Dashboard/SalesReturns/{Index,Create,Show}`, `Dashboard/DiscountApprovals`, `Public/TransactionDetail` | Offline IndexedDB sync (`offlineDb.js`), WebUSB/ESC-POS printer, kamera barcode scanner, numpad/shortcut keyboard, target sentuh kasir, serta template cetak (`PrintInvoiceView`, `ThermalReceipt`) yang wajib tetap terisolasi | Checklist manual QA POS & offline lulus penuh; area cetak tetap light-only; performa checkout terjaga |
| **8 (Opsional)** | Publik, Auth & Onboarding | `Auth/{Login,Register,ForgotPassword,ResetPassword,ConfirmPassword}`, `Setup/Wizard`, `Welcome`, `Public/{Features,Documentation,Roadmap,Contributing,DineMenu,DineOrderStatus}`, `Error` | SEO meta/SSR (`PublicSeo`), halaman tanpa user login (`guest` memakai default klasik) | Tetap klasik sampai ada keputusan eksplisit untuk membuka tema modern di area publik/auth |

### Progres lanjutan: Cafe Noir

- Preset warna `cafe` tersedia sebagai pilihan akun, tanpa mengubah pilihan warna yang tersimpan; permukaan Modern memakai warna netral terang/gelap.
- Dashboard Modern disusun ulang untuk menonjolkan penjualan, transaksi terbaru, dan stok menipis. Form tambah/edit produk mempunyai halaman Modern sendiri, dengan informasi utama sebelum gambar; logika dan bagian form domain tetap digunakan bersama.
- Shell dan area produk/keranjang POS memakai penyesuaian tampilan Modern, sementara alur transaksi dan komponen domain tetap bersama. Pengujian fisik scanner/printer dan alur pembayaran tidak tercakup oleh pemeriksaan visual.
- Domain selain halaman tersebut belum memiliki implementasi Modern khusus dan masih menggunakan compatibility layer. Inventaris Paket 7 di atas tetap menjadi backlog, bukan daftar domain yang sudah dimigrasikan.
