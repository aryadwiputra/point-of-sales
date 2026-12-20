# Ekosistem pengembang: sandbox API + plugin tema + tooling

Status: ready-for-human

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
