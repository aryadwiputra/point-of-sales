# Offline observability & retry queue

Status: resolved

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

## Resolution (2026-12-20)

Selesai — Fase A implementasi penuh:

- **Observability**: `OfflineQueuePanel` di kolom cart POS (summary pending/syncing/
  failed/conflict + waktu sinkron terakhir; daftar record failed/conflict dengan tombol
  per record). Panel tersembunyi saat antrean kosong.
- **Backoff**: `backoffDelayMs` (30s ×2^n, cap 10m) + `canAutoRetry` + `OFFLINE_MAX_ATTEMPTS`
  (8). Flush hanya mengirim record yang eligible; `next_attempt_at` di-set tiap percobaan;
  timer menjadwalkan retry otomatis saat masih online.
- **Intervensi**: `retryQueueRecord` (Coba lagi), `overrideQueueData` + dialog qty (Ubah
  qty), `discardQueueRecord` (Buang), `retryAll` saat semua percobaan habis.
- **Hook**: `useOfflineSync` sekarang mengekspor `queueSummary`, `queueRecords`,
  `retryRecord`, `discardRecord`, `overrideRecordQty`, `flushPendingTransactions`.
- **Test**: `offlineBackoff.test.ts` (4) + `OfflineQueuePanel.test.tsx` (5); suite vitest
  118 passed; php artisan test 14 passed (6049 assertions); lint/typecheck/build bersih.
- **QA browser**: record failed + conflict ter-render, dialog override mengubah qty
  (1→3), discard menghapus, panel hilang saat antrean kosong.

Commit: (lihat CHANGELOG/commit berikutnya)
