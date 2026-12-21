# Ekosistem pengembang: sandbox API + plugin tema + tooling

Status: resolved

Dibuat: 2026-12-20

Sumber: `.scratch/v3.3-directions/spec.md` — Fase D.

## Latar belakang

Dokumentasi Scramble/OpenAPI sudah ada (`/docs/api`, `/docs/api.json`). Belum ada sandbox
try-it, mekanisme plugin/tema pihak ketiga, dan tooling kontribusi.

## Pekerjaan

1. API sandbox/try-it dengan request contoh + mode read-only vs write.
2. Plugin/tema pihak ketiga: folder/service provider ter-discover yang menambah endpoint,
   event, dan tema — minimal satu plugin contoh resmi.
3. Tooling: `docs/contributing/` + script `composer run qa` (test, pint, lint, typecheck, build).

## Test

Sandbox API dapat dicoba tanpa instalasi kedua; plugin contoh terpasang.

## Kriteria selesai

Plugin contoh terpasang dan berfungsi; suite penuh hijau.

## Comments

## Resolution (2026-12-21)

Selesai — Fase D implementasi penuh:

- **Sandbox API**: Scramble try-it aktif (`hideTryIt: false`); endpoint plugin
  terdokumentasi otomatis. `@example` ditambahkan ke controller plugin.
- **Plugin/tema pihak ketiga**: mekanisme `plugins/` + `config/plugins.php` +
  `PluginServiceProvider` (enable/disable tanpa hapus file). Plugin contoh resmi
  `HelloWorld`: endpoint `GET /api/v1/hello-world` (hits counter), event
  `HelloWorldEvent`, dan tema appearance `hello` via `Appearance::registerTheme`
  (shared prop `appearanceThemes`; form klasik & modern render tema dinamis).
- **Tooling**: `composer run qa` (test → pint → lint → typecheck → vitest → build)
  + `docs/contributing.md` (setup, gerbang kualitas, konvensi kode, QA matrix,
  plugin, issue tracker).
- **Test**: `PluginTest` (5 test: endpoint + hits, event, tema teregistrasi,
  shared props, appearance request) — suite penuh 14 passed (6119 assertions).
- **Docs**: `appearance-theme.md` (section Plugin & tema), `feature-index.md`,
  `docs/README.md`, CHANGELOG [Unreleased].

Keputusan desain: plugin = ServiceProvider ter-daftar (bukan package Composer)
agar cukup satu repo; tema plugin mendaftarkan slug ke preset `appearance.themes`
(divvalidasi `UpdateAppearanceRequest` otomatis) dan dikirim ke frontend via
shared prop — tanpa CSS khusus per tema (plugin bebas menambah token/CSS sendiri).
