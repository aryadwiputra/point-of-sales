# Fase 6 — i18n & Accessibility Label Completion

**Status:** Approved for implementation on 2026-12-07.

**Goal:** Close the hardcoded Indonesian text left outside the fase 4/5 scanners: template-literal aria labels, confirm-dialog descriptions, interpolated text nodes, and help paragraphs. Add a source guard so new hardcoded Indonesian UI text fails the test suite.

**Builds on:** `docs/adr/0004-frontend-ui-structure.md` and the fase 5 locale-format spec. Fase 4 covered JSX attributes and plain text nodes; template literals and text mixed with `{…}` expressions were not detected.

## 1. Decisions

| Topic | Decision |
|---|---|
| Generic labels | Reusable `common.a11y.*` keys with `{{name}}` / `{{index}}` interpolation for view, select, edit, delete, price, notes, physical stock, save, and QR actions. |
| Confirm dialogs | Entity-specific description keys under the existing module namespace (for example `customers.deleteDescription`). Wording keeps the current meaning; names are interpolation values. |
| Interpolated text | Text adjacent to expressions becomes one key with interpolation (for example `aging.dueSoonCount`, `receivables.noteCount`) and plural suffixes where a count is involved. |
| Help paragraphs | Existing module namespaces gain `*Hint` keys; both locale files change together. |
| Service fallback | `Services/http.ts` uses the shared i18n instance for its fallback error message; services have no React hook. |
| Guard | New architecture test scans string/template literals for a curated Indonesian word list and fails outside the locale files and tests. |
| Visual behavior | Unchanged: same text in Indonesian, English text in English. No layout or route changes. |

**Non-goals:** Mobile card layouts, page decomposition, new UI primitives, backend messages, database-provided names.

## 2. Workstreams

### 2.1 Template literals

- `aria-label` and `IconButton` labels for view/select/edit/delete/price/notes/physical-stock/save/QR actions.
- Confirm-dialog descriptions such as `Hapus pelanggan "X"?`, `Hapus grup "X" beserta semua opsinya?`, `Finalize sesi X? Stok akan disesuaikan.`
- Page and `Head` titles that interpolate a name or document number.

### 2.2 Interpolated text and help copy

- Brace-mixed labels: `Total tagihan`, `Kurang {amount}`, `Jatuh tempo:`, `Catatan:`, `Total:`, `Sisa`, `Dibuat oleh`, `Difinalisasi oleh`, list counts such as `Daftar Rekening ({count})`, `{count} nota`, `{count} akan jatuh tempo`.
- Remaining help paragraphs in product components/units/pricing, member registration, campaign/segment forms, kitchen station mapping, sales-return draft/split notes, payment settings, target settings, stock-opname instructions, and the error-page hint.
- `Services/http.ts` server-error fallback.

## 3. Guard

The architecture test scans every `.ts`/`.tsx` source file except locales and tests:

- Build a list of string/template literals (single, double, backtick).
- Fail when a literal contains a curated Indonesian word (`Belum`, `Tidak`, `Sudah`, `Gagal`, `Berhasil`, `Simpan`, `Hapus`, `Tambah`, `Cari`, `Pilih`, `Kembali`, `Batal`, `Ubah`, `Tutup`, `Buka`, `Pelanggan`, `Produk`, `Supplier`, `Retur`, `Hutang`, `Piutang`, `Laporan`, `Pengaturan`, `Satuan`, `Rekening`, `Diskon`, `Voucher`, `Pesanan`, `Meja`, `Dapur`, `Kasir`, `Penjualan`, `Pembayaran`, `Catatan`, `Tanggal`, `Jumlah`, `Harga`, `Stok`, `Gudang`, `Kategori`, `Wajib`, `Opsional`).
- Exclude identifiers, class names, route strings, and file paths by skipping literals that look like CSS classes, imports, URLs, or route names.

## 4. Acceptance

- Guard test passes with zero violations.
- Browser check with `?lang=en`: delete-confirm dialogs are English; page/Head titles interpolate names in English; dashboard help copy is English.
- Browser check with `?lang=id`: Indonesian copy unchanged.
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 warnings.
- `npx vitest run --passWithNoTests` → all tests pass.
- `PUPPETEER_SKIP_DOWNLOAD=true npm run build` → succeeds.
