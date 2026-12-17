# Roadmap housekeeping — verifikasi dan pindahkan laneNow ke rilis

Status: ready-for-agent

Dibuat: 2026-12-17

Sumber: `.scratch/post-roadmap-followups/spec.md` — Fase 0.

## Latar belakang

Roadmap publik (`/` dan `/roadmap`) masih mencantumkan tiga item di `laneNow` dengan status "In progress":

1. Multi-outlet stabilisation
2. F&B menu modifiers
3. API hardening

Ketiganya secara implementasi sudah tercakup di rilis v3.1.x (stabilisasi multi-outlet, modifier + HPP per modifier, dan hardening API: token expiry, abilities, secure headers). Konten roadmap perlu dicocokkan dengan kondisi repo.

## Pekerjaan

1. Verifikasi satu per satu bahwa ketiga item `laneNow` benar-benar sudah tercakup kode + test:
   - Multi-outlet stabilisation: audit commands, `inventory:reconcile`, test stok multi-outlet.
   - F&B menu modifiers: modul modifiers, HPP per modifier (sudah rilis), test.
   - API hardening: token expiry, Sanctum abilities, secure headers, test.
2. Jika terverifikasi: pindahkan ketiga item dari `laneNow` ke seksi "Rilis" pada:
   - `resources/js/Pages/Welcome.tsx`
   - `resources/js/i18n/locales/id.json`
   - `resources/js/i18n/locales/en.json`
3. Jika ada yang belum benar-benar selesai: tetap di `laneNow` dengan catatan status yang jujur — jangan pindahkan buta.
4. Update `CHANGELOG.md` bila perubahan user-visible di roadmap tercatat.

## Kriteria selesai

- Halaman `/` (ID + EN) menampilkan `laneNow` sesuai kondisi sebenarnya.
- Tidak ada key i18n yang hilang atau sisa referensi item lama.
- `npm run lint`, `npm run typecheck`, `npm run build`, `php artisan test` hijau.
- QA browser: `/` dan `/roadmap` di ID + EN, light/dark.

## Comments
