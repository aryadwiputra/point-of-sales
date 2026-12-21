# Kontribusi

Panduan berkontribusi ke **Dikasir** — sistem kasir (POS) open source Laravel + Inertia/React untuk UMKM Indonesia.

Kembali ke indeks dokumentasi: `docs/README.md`

## Setup

```bash
composer install
PUPPETEER_SKIP_DOWNLOAD=true npm install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
composer run dev
```

Pertama kali jalan redirect ke `/setup` untuk membuat admin dan profil toko. Data demo opsional: `php artisan seed:demo --force` (jangan dijalankan di produksi).

## Alur kerja Git

1. Branch dari `development`: `git checkout -b feature/nama-fitur development`
2. Buat PR ke `development`
3. PR ke `main` hanya dari `development` via branching release
4. Rilis: branch `release/X.Y.Z` dari `development` → QA → merge ke `main` → tag `vX.Y.Z` → merge balik ke `development`

Pastikan `composer run qa` lulus sebelum PR.

## Gerbang kualitas

Semua gerbang dijalankan dengan satu perintah:

```bash
composer run qa
```

Itu menjalankan berurutan (gagal → berhenti):

| Gerbang | Perintah | Cakupan |
|---|---|---|
| Test PHP | `php artisan test` | PHPUnit, SQLite in-memory |
| Style PHP | `vendor/bin/pint --test` | PSR-12 via Laravel Pint |
| Lint JS/TS | `npm run lint` | ESLint (`--max-warnings=0`) |
| Typecheck | `npm run typecheck` | `tsc --noEmit` |
| Test JS | `npm test` | Vitest |
| Build | `npm run build` | Vite (client + SSR) |

Catatan: CI (`.github/workflows/deploy.yml`) menjalankan gerbang serupa **tanpa** `npm run typecheck`.

## Konvensi kode

- **PHP**: PSR-12 (Pint). Controller API memakai trait `ApiResponder` (`ok`/`paginated`).
- **Test**: pakai `RefreshDatabase`; seed `PermissionSeeder → RoleSeeder → UserSeeder`. Admin `arya@gmail.com`, kasir `cashier@gmail.com` (password `password`).
- **API**: `Sanctum::actingAs($user, ['*'])` di test; abilities mengikuti nama permission.
- **SQLite in-memory**: jangan asumsikan fitur MySQL. Set `tax_rate=0` pada produk test kalau pajak bukan objek uji.
- **Stok**: `product_warehouse.stock` adalah sumber operasional; `products.stock` agregat global — update keduanya dalam transaksi yang sama.
- **i18n**: string UI di `resources/js/i18n/locales/{id,en}.json` — selalu tambah kedua bahasa.
- **Tema**: halaman baru mengikuti pola `Appearance::page()` + registry `config/appearance.php` (lihat `docs/features/appearance-theme.md`).

## QA matrix (perubahan UI)

Sebelum PR, verifikasi perubahan UI di browser:

- Desktop + mobile (390px)
- Light + dark (`data-appearance-mode`)
- ID + EN (toggle bahasa)
- Tema klasik + modern (jika menyentuh appearance)
- Permission terbatas (cashier vs manager vs super-admin) bila menyentuh otorisasi

## Issue tracker & tiket

Speks dan tiket hidup di `.scratch/<feature>/issues/NN-<slug>.md` (markdown, bukan GitHub Issues). Konvensi lengkap: `docs/agents/issue-tracker.md`, role triage: `docs/agents/triage-labels.md`, domain: `docs/agents/domain.md`.

## Plugin

Plugin pihak ketiga/bundled hidup di `plugins/` (namespace PSR-4 `Plugins\`). Satu plugin = satu ServiceProvider yang mendaftarkan route/event/tema. Aktifkan lewat `config/plugins.php`:

```php
'plugins' => [
    'hello-world' => [
        'provider' => Plugins\HelloWorld\Providers\HelloWorldServiceProvider::class,
        'enabled' => true,
    ],
],
```

Langkah plugin baru: buat `plugins/<Slug>/Providers/<Slug>ServiceProvider.php`, daftarkan di `config/plugins.php`, lalu `composer dump-autoload`. Contoh lengkap: `plugins/HelloWorld/` (endpoint `GET /api/v1/hello-world`, event `HelloWorldEvent`, tema appearance `hello`).

## Dokumentasi

- Modul: `docs/features/` (satu file per domain, indeks di `docs/feature-index.md`)
- Arsitektur: `docs/architecture-overview.md`
- Konfigurasi: `docs/configuration.md`
- Manual QA: `docs/testing-manual.md`
- ADR: `docs/adr/`

## Lisensi

GNU Affero General Public License v3.0 (AGPL-3.0)