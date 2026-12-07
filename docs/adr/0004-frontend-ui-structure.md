# ADR 0004: Frontend UI Structure

## Status

Accepted.

## Context

The frontend mixed visual primitives, dashboard chrome, page orchestration, and domain widgets in the same folders. Form fields were duplicated, modals were fragmented, and several components depended on Inertia, axios, SweetAlert, or page-level state.

## Decision

- `resources/js/Components/UI` contains presentational primitives only: layout, typography, form controls, overlays, data display, and input helpers.
- Current primitives: `Button`/`IconButton`, `Input`, `Textarea`, `Select`, `Combobox`, `Checkbox`, `Radio`, `Switch`, `Field`, `Fieldset`, `Label`, `FieldError`, `SearchInput`, `DateInput`, `DateTimeInput`, `Modal`, `Drawer`, `ConfirmDialog`, `PromptDialog`, `Card`, `StatCard`, `EmptyState`, `PageHeader`, `Table`, `Repeater`. Pagination chrome lives in `Components/App/Pagination`.
- `resources/js/Components/App` contains dashboard chrome.
- Domain folders (`POS`, `DineIn`, `Kitchen`, `Receipt`, `Barcode`, `Brand`) contain domain composition.
- `resources/js/Layouts` contains page shells only.
- `resources/js/Pages` contains route screens and page-local composition.
- UI components never import Inertia, axios, services, or pages.
- Forms use `Field` plus `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `DateInput`, or `DateTimeInput`. `DateInput`/`DateTimeInput` render a custom calendar popover, and single-value `Select` renders a custom Headless UI listbox; multiple-value `Select` intentionally keeps the native control. Date and datetime controls never use native `<input type="date">` outside `DateInput`/`DateTimeInput`.
- Repeated form rows use `Fieldset` and `Repeater`; searchable selects use `Combobox`; binary settings use `Switch`.
- Standard modals use `UI/Modal`; destructive confirmations use `UI/ConfirmDialog`.
- Side panels use `UI/Drawer`; text-input confirmations use `UI/PromptDialog`.
- Tables use `UI/Table`; page headers, cards, empty states, and stat tiles use `PageHeader`, `Card`, `EmptyState`, and `StatCard`. List tables use `Table.Card` for the header/container and `Table.Empty` for the in-table empty row; `EmptyState` is for grid-only views.
- Tables use one visual shell. `Table.Card` owns the border, radius, shadow, and header spacing (`border-b px-5 py-4`); the inner `Table` is flush with no border, radius, or padding. Tables nested inside an existing card stay bare and use `mt-4`/`mt-3` spacing instead of adding another `Table.Card`.
- Page headings are text-only. Icons belong in actions, cards, stats, and empty states, never inside an `<h1>`.
- Currency, date, and number formatting live in `Utils/format.ts`.
- Colors use slate, primary, success, warning, and danger only.
- Radius scale (one source): controls `rounded-lg`, cards/surfaces `rounded-xl`, modals, drawers, and hero/gradient cards `rounded-2xl`, badges/pills/dots `rounded-full`. No `rounded-md`, `rounded-sm`, `rounded-3xl` outside documented marketing CTAs; full-width row overrides (`!rounded-none`) are the only `rounded-none` usage.
- Dark surface contract (3 tiers): page background `slate-950`, card/surface `slate-900`, elevated (dropdown, popover, nested panel, hover row) `slate-800`. Borders `slate-800`. Public light-only pages stay `bg-slate-50`.
- Stat tiles use `UI/StatCard`: flat `tone` variant or `gradient` variant (`gradient` + optional `trend` + `progress`). Local gradient stat cards inside pages are not allowed.
- Date controls use `UI/DateInput` (headlessui `Popover` for the panel: focus trap, escape, outside-click) with roving-tabindex arrow-key navigation (`←→` ±1 day, `↑↓` ±7 days, `Home`/`End`) and `aria-selected`/`aria-current` on day cells. The panel and grid are `role="grid"`/`columnheader`; day cells stay native buttons.
- POS user-facing strings live in the `transactions` and `customers` namespaces (plus `common.*` for shared labels); no hardcoded strings in POS components, hooks, layout, or page. Cart items render through `Components/POS/CartItem` (extracted from the PosCartTable IIFE).
- All user-facing strings across `Pages`, `Components`, and `Layouts` resolve through `react-i18next`; new keys are added to `id.json` and `en.json` together (the architecture test keeps the locales key-for-key aligned). UI primitives may import `react-i18next` only for presentational fallbacks (aria labels, placeholders, dialog defaults); the rest of a primitive's copy comes from props.

## Consequences

New pages compose existing primitives. Reviewers can reject a page that invents its own field, modal, or formatter. The legacy `Dashboard` primitives are removed after migration.
## Follow-up hardening (2026-11-29)

- Every dashboard, auth, profile, and setup page uses `PageHeader`; headings remain text-only. `PageHeader` itself owns the only page-title `<h1>`, alongside the dashboard navbar title and the documented Welcome/Error/Public marketing heroes.
- Status labels and tones live in `Utils/status.ts`; `Badge` renders them. Cashier shift, stock opname, aging bucket, dine order, sales return, purchasing, receivable, payable, and campaign statuses share one source.
- Report summary cards use `Components/Reports/SummaryCard`. Entity cards may keep local layout but use `UI/Card` as their shell.
- `Utils/format.ts` owns currency, number, percentage, date, datetime, and time formatting. Local formatter definitions are not allowed.
- App chrome lives in `Components/App`; the old `Components/Dashboard` primitive folder and Breeze component set are removed.
- Common action labels use `common.buttons.*` from `react-i18next`; `id` and `en` locales stay key-for-key aligned.
- `architecture.test.ts` enforces UI import boundaries, PageHeader adoption, shared formatters/statuses, no raw form controls, no raw tables outside the UI layer, no legacy imports, no native blocking dialogs, no raw modal shells outside UI/layouts, locale parity, and removal of dead legacy files.
- Every application, detail, report, and editable line-item table uses `UI/Table` primitives (`Table.Card`, `Table.Thead`, `Table.Tbody`, `Table.Tr`, `Table.Th`, `Table.Td`, `Table.Empty`). Numeric and action columns use `align`.
- Accepted exceptions remain print-only templates (`PrintInvoiceView`), the static public Contributing table, WebUSB/ESC-POS byte encoding, popup print, camera mount, the SVG floor map, the custom keypad, multiple-value native selects, and marketing/error hero headings.

## Follow-up hardening (2026-12-07)

- Fase 4 i18n complete: every user-facing string in `Pages`, `Components`, `Layouts`, and render-side utils resolves through `react-i18next`; only brand names, author credit, static code samples, and database-provided names stay literal.
- `Utils/status.ts` stores i18n keys, not labels. `statusMeta(statusMap, value, t)` and `voucherStatus(voucher, t)` translate at the call site, so all badge statuses across modules follow the active locale. Status keys live in the `status.*` namespace.
- `Utils/escpos.ts` uses the shared i18n instance for receipt labels and printer errors, since it is not a React component.
- `Components/Reports/insightsConfig.ts` stores label keys; helper `coverageStatusLabel`/`promoStatusLabel` translate them. Pricing rule constants store keys consumed by `t(option.key)`.
- New locale keys are added to `id.json` and `en.json` together; `architecture.test.ts` keeps the two files key-for-key aligned.

## Follow-up hardening (2026-12-07, fase 5)

- `Utils/format.ts` derives its locale from `i18n.language`: `en` formats as `en-GB` (day-first dates, 24-hour time), every other language as `id-ID`. Formatters are cached per locale and options.
- Currency stays `IDR` with `currencyDisplay: "narrowSymbol"`, so both languages show `Rp`; grouping follows the active language.
- Direct `Intl.NumberFormat`/`Intl.DateTimeFormat`/`toLocale*` with an explicit locale is allowed only in `Utils/format.ts`, `Components/UI/DateInput.tsx`, and `Pages/Public/Roadmap.tsx`. The architecture test enforces this allowlist.
- Count-based translation keys use i18next plural suffixes (`_one`/`_other`); Indonesian supplies identical forms, English supplies singular/plural text.
- Tables and detail views use `formatDate`/`formatDateTime`/`formatTime`; raw ISO timestamps are not rendered.

## Follow-up hardening (2026-12-07, fase 6)

- Template literals are UI text too: aria labels, icon-button labels, confirm-dialog descriptions, and interpolated page titles use `t()` with interpolation, not string concatenation.
- Interpolated text nodes use a single translated key with interpolation; count-based text uses plural suffixes.
- Help paragraphs and settings guidance use module `*Hint` keys in both locale files.
- `Services/http.ts` uses the shared i18n instance for its fallback error; services and non-React utilities import `i18n` directly when they cannot use a hook.
- `architecture.test.ts` scans string/template literals for a curated Indonesian word list (excluding locale files, tests, comments, CSS classes, route names, and i18n keys) and fails on new hardcoded UI text.

## Follow-up hardening (2026-12-07, fase 7)

- Document lists render a table at `sm` and above and a card list below it: `Table.Card` gets `className="hidden sm:block"`, the card list gets `sm:hidden`.
- Mobile cards are one `Link` per document to its detail page; the card shows the document identity, status badge, party, and document-specific metadata. Lists never duplicate detail actions.
- Card lists mirror the table empty copy with the same i18n key. Desktop columns, filters, and pagination stay unchanged.
- New card fields use singular labels (`common.labels.customerSingular`, `suppliers.singular`) even when the desktop table header uses the plural noun.
