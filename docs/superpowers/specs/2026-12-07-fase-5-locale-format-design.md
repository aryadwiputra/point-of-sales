# Fase 5 — Locale-Aware Formatting & Pluralization

**Status:** Approved for implementation on 2026-12-07.

**Goal:** Make numbers, dates, times, currency grouping, and pluralized counts follow the active UI language (`id` / `en`) instead of always using Indonesian formats, without changing the store currency (`IDR`, displayed as `Rp`).

**Builds on:** `docs/adr/0004-frontend-ui-structure.md` (fase 4 i18n) and `Utils/format.ts`.

## 1. Decisions

| Topic | Decision |
|---|---|
| Locale source | `i18n.language` is the single source of truth. `en` maps to `en-GB` (day-first dates, 24-hour time); every other value maps to `id-ID`. |
| Currency | Always `IDR` with `currencyDisplay: "narrowSymbol"`, so the symbol stays `Rp` in both languages. Grouping follows the active locale (`Rp 101.000` in `id`, `Rp 101,000` in `en`). |
| Numbers | Follow the active locale: `id-ID` → `1.234.567`, `en-GB` → `1,234,567`. |
| Dates | Follow the active locale. `en-GB` keeps the existing day-first order and 24-hour time, minimizing layout changes. |
| Plurals | Count-based keys use i18next plural suffixes (`_one`, `_other`). Indonesian supplies identical `_one`/`_other` text; English supplies singular/plural text. |
| Cache | Formatters are cached per locale + options; no allocation per render call. |
| Direct locale calls | `Intl.*`/`toLocale*` with an explicit locale is allowed only in `Utils/format.ts`, `Components/UI/DateInput.tsx`, and `Pages/Public/Roadmap.tsx`. Everything else uses shared helpers. |
| Backend | No PHP, route, payload, or validation changes. PDF/Dompdf output stays out of scope. |

**Non-goals:** translating database-provided names, changing the currency itself, timezone handling, adding new languages, or changing visual layout.

## 2. Behavior

### 2.1 Formatting helpers (`Utils/format.ts`)

- `formatCurrency(value)` — IDR, narrow symbol, zero decimals, locale grouping.
- `formatNumber(value, options?)` — locale grouping/decimals.
- `formatPercentage(value)` — delegates to `formatNumber`.
- `formatDate`, `formatDateTime`, `formatTime` — locale-aware `Intl.DateTimeFormat`, preserving the current option-merging rules and `-` fallback for empty/invalid input.
- Switching language through the language switcher reloads the page, so module-level caches keyed by locale stay correct.

### 2.2 Plural keys

The following keys move from `{{count}} …` base strings to `_one` / `_other` forms in both locale files:

- `products.registered`
- `transactions.pendingSync`, `transactions.itemCount`, `transactions.heldItemCount`, `transactions.historyCount`
- `pricingRules.itemRuleCount`
- `reports.sales.ordersCount`, `reports.insights.ordersCount`, `reports.insights.newCustomers`, `reports.insights.repeatCustomersCount`, `reports.insights.windowDays`
- `dineIn.occupiedSummary`, `dineIn.guestsSummary`
- `receipt.tenderCount`

All current call sites already pass `count`; no call-site changes are required for the suffix lookup.

### 2.3 Direct formatting removal

Every `toLocaleString("id-ID")`, `toLocaleDateString("id-ID")`, `toLocaleTimeString("id-ID")`, and inline `Intl.*("id-ID")` in application code is replaced by a shared helper:

- Money displays → `formatCurrency`
- Counts/quantities → `formatNumber`
- Dates/timestamps → `formatDate` / `formatDateTime` / `formatTime`

`DateInput` month/date labels use the same language mapping (`en` → `en-GB`) so the calendar header matches the formatted input value.

## 3. Guardrails

- New architecture test: fail when a source file outside the allowlist contains `toLocale*("id-ID")` or `new Intl.(NumberFormat|DateTimeFormat)("id-ID")`.
- Locale parity test continues to require identical key sets in `id.json` and `en.json`, including plural suffixes.
- New tests:
  - `Utils/format.test.ts`: id and en number/date/currency output.
  - i18n plural test: English singular/plural and Indonesian invariant text.

## 4. Files

- Modify: `resources/js/Utils/format.ts`, `resources/js/Utils/format.test.ts`
- Modify: `resources/js/Components/UI/DateInput.tsx`
- Modify: all files listed by the direct-locale scan (reports, POS, pricing preview, products, vouchers, members, customers, kitchen, printer settings, dine-in orders, public dine menu)
- Modify: `resources/js/i18n/locales/id.json`, `resources/js/i18n/locales/en.json`
- Modify: `resources/js/architecture.test.ts`
- Create: `resources/js/i18n/i18n.test.ts`
- Modify: `docs/adr/0004-frontend-ui-structure.md`

## 5. Acceptance

- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 warnings.
- `npx vitest run --passWithNoTests` → all tests pass (existing + new).
- `PUPPETEER_SKIP_DOWNLOAD=true npm run build` → succeeds.
- Browser checks with `?lang=en`:
  - Dashboard/report counts use English grouping.
  - Dates in history/shift/member views use English month names.
  - Receipt and pricing preview keep `Rp` and follow locale grouping.
  - POS counts match the selected language; no raw locale artifacts (`en-US` date order, 12-hour clock) appear.
- Browser check with default `id` preserves current Indonesian output.
