# Hardening keamanan — CSP enforce + legacy single-outlet bypass default false

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 2.

## Latar belakang

1. **CSP masih Report-Only.** `Content-Security-Policy` dikirim sebagai `Content-Security-Policy-Report-Only` (report-only) — pelaporan ada, enforcement belum. Inline script/style masih banyak dipakai sehingga enforcement berisiko mematahkan halaman.
2. **`SECURITY_LEGACY_SINGLE_OUTLET_BYPASS` default `true`.** Instalasi single-outlet lama masih lolos otorisasi multi-outlet. Default baru seharusnya `false`, dengan jalur migrasi yang jelas.

## Pekerjaan

### CSP enforce

1. Audit seluruh halaman: kumpulkan violation yang dilaporkan report-only (console browser + header `Report-To`/`Report-Only`), klasifikasikan per sumber (inline script, inline style, eval, font, connect-src, image-src).
2. Putuskan per violation: nonce-kan (paling aman untuk script inline Blade/Vite), hash-kan, pindahkan ke file, atau perbarui directive (mis. `connect-src` untuk webhook/poll).
3. Ubah header jadi enforce (`Content-Security-Policy`), pertahankan report-only sebagai canary bila perlu (bisa dual header sementara).
4. Verifikasi SSR/hot reload tidak bocor: `public/hot` vs build production.

### Legacy single-outlet bypass

5. Ubah default `SECURITY_LEGACY_SINGLE_OUTLET_BYPASS` → `false`.
6. Cek konsumen bypass: query/otorisasi yang memakai bypass; pastikan single-outlet baru (setup wizard) tidak butuh bypass (sudah satu outlet = satu warehouse `UTM`).
7. Sediakan escape hatch dokumentasi: set env `SECURITY_LEGACY_SINGLE_OUTLET_BYPASS=true` untuk instalasi lama yang masih bergantung.

### Test

8. Test: header CSP enforce ada di semua route (minimal dashboard, POS, setup, publik).
9. Test: tanpa bypass, user single-outlet tetap bisa akses data outletnya (permintaan normal) — bypass hanya untuk kasus lama.
10. Test: dengan bypass true, perilaku lama utuh.

## Kriteria selesai

- Browser dashboard, POS, setup, halaman publik: nol console error CSP, visual identik.
- `php artisan test` (suite penuh), `vendor/bin/pint --test`, `npm run lint`, `npm run typecheck`, `npm run build` hijau.
- QA browser ID + EN, light/dark.
- Catatan di `docs/configuration.md` + `CHANGELOG.md` untuk env baru.

## Comments

Resolution: selesai — commit e82ce48 (CSP di-enforce + bypass default false) + test.
