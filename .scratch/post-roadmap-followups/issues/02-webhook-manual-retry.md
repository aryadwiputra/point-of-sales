# Webhook manual retry per delivery

Status: resolved

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 1.

## Latar belakang

Webhook event API (v3.1.x) sudah punya endpoint, delivery log, dan retry otomatis internal, tetapi tidak ada cara memicu ulang pengiriman manual dari UI. Operator yang memperbaiki kegagalan (mis. endpoint tujuan down sementara) harus menunggu scheduled retry atau menunggu event baru.

## Pekerjaan

### Backend

1. Endpoint retry delivery: `POST` dengan guard permission webhook (`webhooks-access`/sesuai seeder).
2. Validasi status: hanya delivery berstatus gagal/pending yang bisa di-retry; delivery sukses ditolak (409 atau 422).
3. Reset `attempts`, dispatch ulang job/HTTP call ke URL endpoint, simpan hasil (status `delivered`/`failed`, response code, error message) di tabel delivery.
4. Catat audit log (aksi retry + siapa + delivery mana).
5. Idempoten: dua klik berturut-turut tidak mengirim dobel — cek status saat request masuk.

### Frontend

6. Tabel "Pengiriman Terakhir" (`Webhooks/Index` atau komponen terkait): tombol **Kirim Ulang** per baris, disabled untuk status terkirim, dengan konfirmasi (`sweetalert2`).
7. Optimistic update status baris setelah retry; toast hasil (`react-hot-toast`).

### Test

8. Test:
   - retry sukses → status `delivered`, `attempts` bertambah
   - retry gagal → status `failed`, `attempts` bertambah
   - retry delivery sukses → ditolak
   - role tanpa permission webhook → ditolak (403)
   - double retry → satu pengiriman efektif
9. Pertahankan test pengiriman otomatis yang ada (regresi).

### Dokumentasi

10. `docs/features/webhooks.md` — section retry manual.
11. `CHANGELOG.md` + `docs/feature-index.md`.

## Kriteria selesai

- Verifikasi browser dengan listener lokal (seperti verifikasi webhook sebelumnya): delivery gagal → klik Kirim Ulang → status berubah ke terkirim.
- `php artisan test` (suite penuh), `vendor/bin/pint --test`, `npm run lint`, `npm run typecheck`, `npm run build` hijau.
- QA browser ID + EN.

## Comments

Resolution: selesai — commit 5b41e98 (retry manual per delivery) + test.
