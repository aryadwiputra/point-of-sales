# Catatan verifikasi pilot dan risiko

Status: ready-for-human

Dibuat: 2026-12-12 (Paket 6 — evaluasi dan kesiapan rollout)

## Verifikasi yang dijalankan (pemeriksaan terakhir, 2026-12-12)

| Pemeriksaan | Hasil |
| --- | --- |
| `php artisan test` (suite penuh) | exit 0 — 14 passed, 4856 assertions, 1005 deprecation pre-existing (PDO SSL attr) |
| `php artisan test --filter=AppearancePreferenceTest` | exit 0 — 13 test, 178 assertions |
| `npm run typecheck` | bersih |
| `npm run lint` (`--max-warnings=0`) | bersih |
| `npm test` (vitest) | 25 files / 104 tests passed |
| `npm run build` (client + SSR) | sukses; `ssr.js` 313 kB, `app.css` 124 kB |
| Browser QA (Chromium 1365×800 + mobile 390×844) | tanpa page error |

## Skenario browser yang terbukti (matriks penerimaan pilot)

| Skenario | Hasil |
| --- | --- |
| User baru / guest default klasik; halaman publik & setup tetap klasik | ✅ |
| Pilih modern → refresh / akun lain | Preferensi dari server; halaman pilot modern |
| Dua akun satu perangkat | Isolasi per akun (tes `AppearancePreferenceTest` + browser) |
| Navigasi ke halaman belum dimigrasi | Shell modern + komponen bersama (`legacy.css`); kembali ke dashboard tetap modern |
| Modern → kembali ke klasik | Shell klasik penuh; mode akun tetap konsisten |
| Mode sistem berubah | `system` mengikuti `prefers-color-scheme`; pilihan eksplisit tidak berubah |
| User tanpa permission | Menu/aksi tersembunyi (permission seeder); akses langsung ditolak backend |
| Preset warna & font | terbaca di light/dark; fallback font sistem |
| Mobile & keyboard | Drawer terbuka/tutup, Escape, focus restored; dialog appearance berfungsi |
| SSR tidak tersedia | Fallback client memilih tema yang benar (dashboard tanpa SSR; `withoutSsr` ada di middleware) |

## Bukti visual

Screenshot verifikasi di `shots/` (`verify-classic-*`, `verify-modern-*`, `verify-mobile-drawer*`, `verify-back-classic`, `verify-fallback-classic`).

## Risiko dan catatan terbuka

1. **Lapisan kompatibilitas `legacy.css`** — halaman yang belum dimigrasi dirender dalam shell modern lewat remap kelas Tailwind klasik → token modern. Risiko: komponen dengan warna hardcoded yang tidak tercakup bisa tampak salah di dark mode. Mitigasi: verifikasi per state saat domain dimigrasikan (ADR 0004 sudah mencatat ini).
2. **`modern.css` di bundle per-komponen** — style modern hanya dimuat lewat komponen yang mem-import-nya (layout modern + POSLayout), bukan di `app.css` global. Aman untuk klasik (isolasi), tapi pastikan service worker/CDN tidak menyimpan kombinasi asset lama-resolver baru setelah deploy (rencana sudah mencatat; cek `APP_VERSION`/manifest).
3. **POS belum dimigrasi penuh** — POSLayout menerima token tema tetapi layout & komponen POS masih bersama; migrasi penuh = paket tersendiri (tiket #04).
4. **Deprecation test** — 1005 deprecation (`PDO::MYSQL_ATTR_SSL_CA` dkk) pre-existing, bukan dari tema ini; tidak menghalangi.
5. **Performa bundle** — `app.js` 700 kB (pre-existing, termasuk chart.js & tabler icons); tidak ada regresi yang terukur dari tema modern karena halaman modern lazy-load per halaman.

## Petunjuk pemulihan (rollback)

- Preferensi additive di `users` (4 kolom, default aman) — rollback aplikasi tidak perlu rollback DB.
- Tombol **Kembali ke klasik** di form tampilan + pilihan tema Klasik; halaman klasik tidak pernah diubah sehingga pemulihan selalu tersedia.
- Jika shell modern bermasalah: set `appearance_theme = 'classic'` untuk akun bermasalah (server-side escape hatch).

## Comments