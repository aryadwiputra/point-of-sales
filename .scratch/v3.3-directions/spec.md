# Spec: Arah v3.3

Status: resolved
Dibuat: 2026-12-20
Sumber: tiga arah strategis `laneNow` di roadmap publik (`/roadmap`) — hasil audit pasca v3.2.0.

## Konteks

`v3.2.0` rilis dengan 34 fitur (Paket 9 tema Modern, setup wizard single/multi cabang,
webhook event API + retry manual, scanner kamera POS, split payment offline, tukar barang
pada retur, cakupan audit log penuh, CSP enforce, portal pelanggan, HPP per modifier,
approval piutang, kontrol densitas). Roadmap `laneNow` kini menampilkan tiga arah v3.3
yang diturunkan dari `directions` roadmap:

1. **Pengalaman mobile yang lebih dalam** — offline conflict handling, retry queue,
   observability, dukungan master data lebih luas.
2. **Integrasi ekosistem** — payment gateway & kurir, konektor akuntansi, e-commerce.
3. **Ekosistem pengembang** — perluasan dokumentasi API, tema/plugin, tooling kontribusi.

Kondisi hari ini (bukti dari kode):

- `offlineDb.ts` (v3, IndexedDB) sudah punya `status` (`pending|syncing|synced|duplicate|
  conflict|failed`), `attempts`, `last_error`, `last_attempt_at`, `synced_at`,
  `scope_key` isolasi user+warehouse, normalisasi record v1, dan deteksi sync terhenti.
  Yang belum: backoff terkoordinasi antar percobaan, visibilitas antrean di UI,
  conflict resolution yang bisa di-action, dan master data offline terbatas.
- Integrasi hari ini: `MidtransGateway` + Xendit (inbound webhook), WhatsApp gateway
  terpisah. Belum ada kurir pengiriman dan konektor akuntansi.
- API docs: Scramble di `/docs/api` + OpenAPI JSON `/docs/api.json`, token
  `SCRAMBLE_DOCS_TOKEN` opsional — dokumentasi interaktif sudah ada, belum ada sandbox.
- Tema: sistem token + `modern_pages` registry 91 entri; `legacy.css` lapisan kompatibilitas.
  Belum ada mekanisme plugin/tema pihak ketiga.
- `docs/superpowers/` sudah memuat plan lama (modern-theme-plan 2026-12-09).

## Tujuan

Membentuk arah v3.3 menjadi empat fase yang dapat dirilis dan di-revert secara independen,
dengan prioritas risiko-rendah lebih dulu, tanpa mengubah kontrak fitur v3.1/v3.2 yang stabil.

## Non-goal

- Mengganti stack (React/Tailwind/Inertia tetap).
- Migrasi tema klasik → modern penuh (Paket 9 sudah menutup; hanyaPlugin/tema di luar scope).
- Mengubah model multi-outlet/multi-warehouse.
- Aplikasi native Android/iOS baru (PWA tetap).

## Urutan fase

Setiap fase wajib: test perilaku baru + regresi terdekat; update `docs/features/` +
`CHANGELOG.md` bila user-visible; QA browser (desktop + mobile, ID/EN, light/dark) untuk
perubahan UI; lolos `php artisan test` (suite penuh), `vendor/bin/pint --test`,
`npm run lint`, `npm run typecheck`, `npm run build`.

### Fase A — Offline observability & retry queue (risiko: rendah)

Visibilitas antrean sinkronisasi + retry yang bisa di-observasi dan di-intervensi.

- **Antrean di UI**: indikator jumlah antrean pending/failed + status per record di POS
  (sudah ada `refreshPendingCount`; perlu kartu ringkasan: pending, syncing, failed,
  conflict, terakhir sync) dan tombol "Coba lagi" per record failed.
- **Backoff eksponensial** pada flush: `attempts` → delay naik (mis. 0s, 30s, 2m, 10m),
  dicatat di record; tidak ada retry tanpa batas (batas mis. 8 percobaan → `failed` permanen
  dengan aksi manual).
- **Conflict resolution**: record `conflict` (stok habis / harga beda) ditampilkan di UI
  dengan pilihan — ambil stok server / override qty / buang — dan diselesaikan ke server.
- **Test**: backoff menghormati delay; record failed bisa di-retry manual; resolution
  conflict mengubah status ke `synced`; tidak ada double-apply.

**Kriteria selesai**: antrean terlihat & dapat diintervensi di POS; suite penuh hijau;
QA browser mobile.

### Fase B — Master data offline lebih luas (risiko: sedang)

Master data yang dibutuhkan kasir offline tersedia penuh tanpa koneksi.

- **Cache master data offline**: produk, kategori, harga/price list, customer, member,
  region (provinsi/kab/kec/desa), supplier — dengan TTL + invalidasi saat online
  (refresh saat `online` event). Store `products/customers/pricing` sudah ada; perlu
 _categories, _regions, _members, _suppliers.
- **Scan kamera saat offline** sudah bekerja (html5-qrcode tidak butuh server) — pastikan
  tambah ke cart dari cache offline.
- **Split payment offline** (sudah rilis v3.2.0) tetap jalan dengan master data baru.
- **Test**: tambah keranjang offline dengan produk dari cache; harga mengikuti price list
  offline; region tersedia di form customer offline.

**Kriteria selesai**: seluruh alur kasir harian berjalan penuh offline; suite penuh hijau.

### Fase C — Integrasi ekosistem: kurir + akuntansi (risiko: sedang)

Dua konektor pertama dari arah "Integrasi ekosistem".

- **Kurir pengiriman**: integrasi kurir lokal (Biteship/Kurir/ RajaOngkir — keputusan
  per fase) untuk ongkir + label pengiriman pada transaksi pengiriman; fallback manual.
- **Konektor akuntansi**: ekspor journal ke format yang bisa diimpor akuntansi umum
  (CSV/Excel mapping jurnal penjualan & pembelian); minimal satu konektor penuh.
- **Test**: kalkulasi ongkir; ekspor jurnal menghasilkan baris yang benar; webhook
  `transaction.completed` membawa data kurir bila ada.

**Kriteria selesai**: satu kurir + satu konektor akuntansi berfungsi end-to-end;
suite penuh hijau; docs `docs/features/` baru.

### Fase D — Ekosistem pengembang: sandbox API + plugin tema (risiko: sedang–tinggi)

- **API sandbox/try-it**: dokumentasi Scramble + OpenAPI dengan request contoh dan
  mode read-only vs write; contoh response nyata.
- **Plugin/tema pihak ketiga**: mekanisme daftar plugin (mis. folder `plugins/` atau
  service provider ter-discover) yang dapat menambah endpoint, event, dan tema —
  minimal satu contoh plugin resmi (mis. demo theme plugin).
- **Tooling kontribusi**: `docs/contributing/` (setup, test, QA matrix, conventional
  commits) + script `composer run qa` yang menjalankan seluruh gerbang (test, pint,
  lint, typecheck, build).

**Kriteria selesai**: sandbox API dapat dicoba tanpa instalasi kedua; plugin contoh
terpasang; suite penuh hijau.

## Ringkasan urutan

1. Fase A — Offline observability & retry queue (rendah, cepat, terisolasi)
2. Fase B — Master data offline lebih luas
3. Fase C — Integrasi kurir + akuntansi
4. Fase D — Sandbox API + plugin tema + tooling

Fase A dan B menutup arah "Pengalaman mobile"; Fase C arah "Integrasi ekosistem";
Fase D arah "Ekosistem pengembang". Mulai dari Fase A.

## Resolution (2026-12-21)

Keempat fase selesai dan rilis di v3.3.0:

- **Fase A** — offline observability & retry queue (tiket 01, commit 1f42eef).
- **Fase B** — master data offline + cart lokal penuh (tiket 02, commit 6b45a12).
- **Fase C** — kurir pengiriman + konektor akuntansi (tiket 03, commit f74bf2b).
- **Fase D** — mekanisme plugin + tema + sandbox API + `composer run qa` +
  `docs/contributing.md` (tiket 04, commit 39e918b..ad77ac2).

Semua tiket 01–04 resolved; suite penuh hijau (6119 assertions) di tiap fase.
