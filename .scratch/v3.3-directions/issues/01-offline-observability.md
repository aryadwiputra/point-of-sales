# Offline observability & retry queue

Status: ready-for-human

Dibuat: 2026-12-20

Sumber: `.scratch/v3.3-directions/spec.md` — Fase A.

## Latar belakang

`offlineDb.ts` (IndexedDB v3) sudah menyimpan `status` (`pending|syncing|synced|
duplicate|conflict|failed`), `attempts`, `last_error`, `last_attempt_at`, `synced_at`, dan
`scope_key` isolasi. Yang belum: backoff terkoordinasi, visibilitas antrean di UI, dan
conflict resolution yang bisa di-action.

## Pekerjaan

1. Antrean di UI POS: kartu ringkasan (pending, syncing, failed, conflict, terakhir sync)
   + tombol "Coba lagi" per record failed.
2. Backoff eksponensial pada flush: delay naik berdasar `attempts`, batas percobaan
   (mis. 8) → `failed` permanen dengan aksi manual.
3. Conflict resolution: record `conflict` ditampilkan dengan pilihan — ambil stok server /
   override qty / buang — dan diselesaikan ke server.

## Test

- Backoff menghormati delay; failed bisa di-retry manual.
- Resolution conflict mengubah status ke `synced`; tidak ada double-apply.

## Kriteria selesai

Antrean terlihat & dapat diintervensi di POS; QA browser mobile; suite penuh hijau.

## Comments
