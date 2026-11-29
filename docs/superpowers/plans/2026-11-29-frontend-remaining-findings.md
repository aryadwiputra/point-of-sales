# Frontend Remaining Findings Plan

> **For agentic workers:** Execute phase by phase. Use disjoint file groups for parallel work, then review centrally. Do not commit or push unless the user explicitly requests it; stage explicit paths only. Steps use checkbox syntax.

**Goal:** Close the remaining frontend consistency findings after the primitive, form, modal, date, select, and header-icon migrations: unify page headers, remove duplicated formatters/status badges/cards, clean lint debt, finish accessibility gaps, reduce oversized pages, and lock the rules with tests and docs.

**Architecture:** `Components/UI` remains the only presentational primitive layer. `Components/App` owns chrome. Domain folders own domain composition. `Layouts` are shells. `Pages` compose components and page state. Shared formatting lives in `Utils/format.js`; shared status presentation lives in `UI/Badge` plus `Utils/status.js`; shared report summary cards live in a domain component, not duplicated per page.

**Current state:**
- Working tree is uncommitted after the full component migration. Commit in explicit, reviewable groups before starting this plan.
- `npm run lint`: 0 errors, 150 warnings.
- `npm run test`: 49 tests passing across 10 files.
- `npm run build`: passing.
- `Utils/format.js` and `Utils/format.test.js` exist and are adopted by 3 pages.
- `UI/PageHeader` exists but has 0 page consumers; 98 pages still render a local `<h1>`.
- 57 files contains a local formatter definition; 93 definitions total.
- 15 files contain local `statusBadge`/`STATUS_CONFIG` logic.
- 17 local card-like components remain across pages.
- 9 pages exceed 700 lines.
- 5 files use `useTranslation`; most pages still contain hardcoded Indonesian strings.
- 6 scanner hits are accepted false positives: 5 `Radio` controls already wrapped by a native `<label>` and 1 `SearchInput` internal usage. No raw `<input>` exists outside `Components/UI`.
- Accepted exceptions: print-only markup, WebUSB/ESC-POS, popup `document.write`, camera mount, SVG floor map, custom keypad, and native date-picker internals.

**Global constraints:**
- Keep JavaScript/JSX; no TypeScript migration.
- Do not change routes, Inertia prop names, validation rules, payloads, or business behavior.
- `Components/UI` must not import Inertia, axios, `route()`, `router`, services, or pages.
- Colors only slate, primary, success, warning, danger.
- Controls `rounded-lg`; cards `rounded-xl`; modal `rounded-2xl`; badges `rounded-full`.
- Every control stays label-associated; icon-only actions use `IconButton` with a label.
- No new code comments.
- Verify each phase with `npm run lint`, `npm run test`, `npm run build`. Run `vendor/bin/phpunit` only if backend files change.
- Do not commit/push without explicit approval.

---

## Phase Map

| Phase | Scope | Outcome |
|---|---|---|
| R0 | Baseline and commit grouping | Clean, reviewable starting point |
| R1 | PageHeader adoption | One header structure; no stray page `<h1>` |
| R2 | Formatter consolidation | One source for currency/date/number/status |
| R3 | Shared display components | No duplicated summary/empty/card primitives |
| R4 | Lint warning cleanup | 0 warnings, `--max-warnings=0` |
| R5 | Accessibility residuals | Search/radio/icon actions fully labeled |
| R6 | i18n wave | High-traffic pages use translation keys |
| R7 | Page decomposition | No page over 700 lines without an explicit exception |
| R8 | Guardrails and docs | Tests and ADR prevent regression |

---

## R0 — Baseline and Commit Grouping

**Files:** none. This is a review and staging phase.

**Steps:**
- [ ] Confirm `git status` contains only intended frontend work plus the unrelated backend fix.
- [ ] Keep `app/Services/PriceListService.php` and `tests/Feature/Pricing/CompositePricingTest.php` out of frontend commits.
- [ ] Group frontend changes into commits:
  1. UI primitives, App moves, dead-file deletion, architecture tests.
  2. Form/select/date/radio/header migration.
  3. Docs and plan updates.
- [ ] Run `npm run lint`, `npm run test`, `npm run build` before the first commit.
- [ ] Do not push.

**Acceptance:** Frontend baseline is committed or explicitly staged in reviewable groups; backend fix remains separate.

---

## R1 — PageHeader Adoption

**Goal:** Every application page uses `UI/PageHeader`; page-local `<h1>` markup disappears. `Welcome` and `Error` keep their marketing/error hero headings as documented exceptions.

**Files:**
- Modify: `resources/js/Components/UI/PageHeader.jsx` only if a required variant is missing.
- Modify: every page under `resources/js/Pages/Dashboard`, `resources/js/Pages/Auth`, `resources/js/Pages/Profile`, `resources/js/Pages/Setup`.
- Test: `resources/js/Components/UI/Primitives.test.jsx`, `resources/js/architecture.test.js`.

**Rules:**
- Preserve the exact title text and description text.
- Preserve action placement. Put existing action buttons/links into `actions`.
- Do not move page sections into `children` unless they are part of the header.
- Do not change page layout, breadcrumbs, filters, or table placement.
- No icons inside `h1`; `PageHeader` never accepts an icon.
- Auth pages may use `PageHeader` when they have a page title; centered auth hero markup may keep its own heading only if documented as an exception.

**Implementation groups:**
- Group A: index/list pages (AuditLogs, CashierShifts, Categories, CrmCampaigns, CrmReminders, CustomerSegments, CustomerVouchers, Customers, DiscountApprovals, GoodsReceivings, Members, Modifiers, Payables, Permissions, PricingRules, Products, PurchaseOrders, Receivables, Roles, SalesReturns, StockMutations, StockOpnames, StockTransfers, SupplierReturns, Suppliers, Users).
- Group B: detail pages (AuditLogs/Show, CashierShifts/Show, Customers/Show, CustomerSegments/Show, CrmCampaigns/Show, GoodsReceivings/Show, Payables/Show, PurchaseOrders/Show, Receivables/Show, SalesReturns/Show, StockOpnames/Show, StockTransfers/Show, SupplierReturns/Show).
- Group C: form/setup pages (Auth, Profile, Setup/Wizard, Products/Create+Edit, Customers/Create+Edit, Categories/Create+Edit, Settings/*, PricingRules/Form, CustomerVouchers/Form, CustomerSegments/Form, CrmCampaigns/Form, Members/Form, all Create pages).
- Group D: remaining dashboard pages (Dashboard/Index, Aging/Index, Kitchen/Index, Kitchen/Stations, DineIn/Areas, DineIn/Tables, DineIn/Orders, Reports/Sales, Reports/Profit, Reports/Insights, Transactions/Index, Transactions/History, Transactions/Print).

**Acceptance:**
- `rg '<h1' resources/js/Pages` returns only `PageHeader`, `Welcome`, and `Error`.
- No page header uses an icon.
- Header title/description/actions render identically in browser spot checks.
- Architecture test fails if a page outside the allowlist renders `<h1>`.
- `npm run lint`, `npm run test`, `npm run build` pass.

---

## R2 — Formatter and Status Consolidation

**Goal:** All currency/date/number/status presentation comes from shared modules.

**Files:**
- Keep: `resources/js/Utils/format.js`, `resources/js/Utils/format.test.js`.
- Create: `resources/js/Components/UI/Badge.jsx`.
- Create: `resources/js/Utils/status.js`.
- Modify: all files with local `formatCurrency`, `formatPrice`, `formatDate`, `formatDateTime`, `formatTime`, `formatNumber`, `statusBadge`, `STATUS_CONFIG`, `statusConfig`.

**Formatter rules:**
- `formatCurrency` handles `null`, `undefined`, strings, and numbers.
- `formatDate`/`formatDateTime`/`formatTime` return `-` for empty or invalid values.
- Existing output is preserved exactly. Do not change `id-ID`, currency, decimals, or `dateStyle`.
- `posMath.js` may keep `formatPrice` as a re-export alias only if tested callers depend on the name; otherwise import `formatCurrency` directly.

**Status rules:**
- `UI/Badge` is presentational: `tone` (`slate`, `primary`, `success`, `warning`, `danger`), `children`, optional `className`.
- `Utils/status.js` owns maps: payment status, order type, document status, sales-return status/type, kitchen item/ticket status, dine session/bill/order status, payable/receivable status.
- Each map exports `{ label, tone }`; pages render `<Badge tone={meta.tone}>{meta.label}</Badge>`.
- Do not merge unrelated status families into one ambiguous map.

**Migration groups:**
- Finance: Aging/Index, Payables/Index+Show, Receivables/Index+Show, CashierShifts/Index+Show, DiscountApprovals, Transactions/History.
- Reports: Reports/Insights, Reports/Sales, Reports/Profit.
- Inventory/purchasing: GoodsReceivings/Index+Show, PurchaseOrders/Create+Index+Show, StockMutations/Index, StockOpnames/Index+Show, StockTransfers/Index+Show, SupplierReturns/Create+Index+Show.
- Sales/catalog/CRM: Products/Index, PricingRules/Index, SalesReturns/Form+Index, Customers/Show, CustomerVouchers/Index, CustomerSegments/Show, CrmCampaigns/Index+Show, Members/Index+Show, Dashboard/Index.
- Components/POS/DineIn/Receipt: BarcodeLabel, BillDrawer, SettleBillModal, SplitBillModal, CustomerHistoryPanel, HeldTransactions, ModifierModal, ProductGrid, TableSelector, ShippingLabel, ThermalReceipt, POSLayout, Transactions/Print, Public/TransactionDetail, Public/DineOrderStatus.
- Settings: Loyalty, PriceListItems, Target.

**Acceptance:**
- No local formatter definition outside `Utils/format.js`.
- No local `statusBadge`/`STATUS_CONFIG` outside `Utils/status.js`.
- Formatter tests cover null, invalid date, zero, string numbers, and large values.
- Status badge output matches the previous labels and tones.
- `npm run lint`, `npm run test`, `npm run build` pass.

---

## R3 — Shared Display Components

**Goal:** Remove duplicated summary, empty, and card-like primitives while preserving intentionally different visual cards.

**Files:**
- Keep: `Components/UI/Card`, `StatCard`, `EmptyState`.
- Create: `resources/js/Components/Reports/SummaryCard.jsx` for the shared gradient report card.
- Modify pages with local `SummaryCard`, `StatCard`, `MetricCard`, `InfoCard`, `ListCard`, `TargetCard`, `ChartCard`, `CardSection`, `EmptyState`.
- Modify entity card pages only to use `UI/Card` inside their local entity cards.

**Rules:**
- Report gradient cards: one shared `Components/Reports/SummaryCard`; do not force them into `UI/StatCard`.
- Dashboard stat tiles: use `UI/StatCard` unless they need a dashboard-specific trend/gradient API.
- Section containers: use `UI/Card`; `CardSection` in PricingRules/Form becomes `UI/Card` plus local heading content.
- Empty states: use `UI/EmptyState`; remove local `EmptyState` in Reports/Insights.
- Entity cards (`ProductCard`, `CustomerCard`, `CategoryCard`, `UserCard`, `RoleCard`) stay page-local but must wrap `UI/Card`; do not create a generic entity card abstraction.
- `AuditLogs/Show` `KeyValueTable` may stay local if it is a small read-only table; otherwise use `UI/Table`.

**Acceptance:**
- One shared report summary card; no duplicate `SummaryCard` definitions.
- No local `EmptyState`.
- Section cards use `UI/Card`.
- Entity cards use `UI/Card` and preserve their existing props and layout.
- `npm run lint`, `npm run test`, `npm run build` pass.

---

## R4 — Lint Warning Cleanup

**Goal:** `npm run lint` reports 0 errors and 0 warnings, enforced with `--max-warnings=0`.

**Current warnings:** 150 total.
- 119 `no-unused-vars`
- 25 `react-hooks/exhaustive-deps`
- 3 `no-prototype-builtins`
- 1 `react-hooks/rules-of-hooks` (`resources/js/Utils/Permission.jsx`)
- 1 `react/no-unknown-property`

**Order:**
- [ ] Fix `Utils/Permission.jsx` hook-order warning first. Do not call `useAuthorization` from `hasAnyPermission`; make it a pure helper or a proper hook.
- [ ] Replace `hasOwnProperty` calls with `Object.prototype.hasOwnProperty.call(...)`.
- [ ] Fix the unknown DOM prop; remove it or map it to a valid prop.
- [ ] Remove unused imports and variables. Do not delete side-effect imports.
- [ ] Fix `exhaustive-deps` one file at a time. For real missing dependencies, verify behavior; for intentional omissions, use a justified disable comment only when the dependency would cause an infinite loop or reset.
- [ ] Change `package.json` lint script to `eslint resources/js --ext .js,.jsx --max-warnings=0`.
- [ ] Re-run `npm run lint` and keep it at zero.

**Acceptance:**
- `npm run lint` exits 0 with zero warnings.
- No broad rule disables; no file-level disables without a specific reason.
- `npm run test` and `npm run build` pass.

---

## R5 — Accessibility Residuals

**Goal:** Close the accepted false positives and remaining unlabeled controls.

**Files:**
- `resources/js/Components/POS/ProductGrid.jsx`
- `resources/js/Components/POS/ModifierModal.jsx`
- `resources/js/Pages/Dashboard/Products/Create.jsx`
- `resources/js/Pages/Dashboard/Products/Edit.jsx`
- Any remaining icon-only action found by `rg 'IconButton'` without `label`.

**Steps:**
- [ ] Give the ProductGrid search an explicit `aria-label` or `label` prop; keep `inputRef` focus behavior.
- [ ] Convert tax-type radio groups in Products Create/Edit to `Fieldset` + `legend` (or keep `Label` + `role="radiogroup"` if layout requires it) and ensure each `Radio` has an accessible name.
- [ ] Convert ModifierModal single-select groups to `Fieldset`/`legend` where layout permits; keep checkbox groups grouped and labeled.
- [ ] Verify every `IconButton` has `label` or `aria-label`.
- [ ] Re-run the scanner `/tmp/opencode/scan_fields.cjs`; expected result is 0 true findings.

**Acceptance:**
- Scanner reports 0 actionable findings.
- Radio groups have group names and individual labels.
- Search inputs have accessible names without losing keyboard/ref behavior.
- `npm run build` passes.

---

## R6 — i18n Wave

**Goal:** Move high-traffic user-facing strings to translation keys without attempting all 122 files in one pass.

**Files:**
- `resources/js/i18n/index.js`
- `resources/js/i18n/locales/id.json`
- `resources/js/i18n/locales/en.json`
- High-traffic pages: `Utils/Menu.jsx`, `Components/App/*`, `Pages/Dashboard/Index.jsx`, `Pages/Dashboard/Transactions/*`, `Pages/Dashboard/Products/*`, `Pages/Dashboard/Customers/*`, `Pages/Dashboard/Settings/*`, `Pages/Setup/Wizard.jsx`, `Pages/Auth/*`.

**Rules:**
- Add keys by screen/domain, not by English phrase.
- Keep Indonesian as the default locale; add English equivalents.
- Do not translate dynamic values, invoice numbers, status codes, or backend messages.
- Do not change visible text during migration; use the existing Indonesian string as the `id` value.
- Do not migrate print-only templates in this phase.

**Waves:**
- Wave 1: app chrome and shared actions (`Simpan`, `Batal`, `Hapus`, `Tambah`, `Cari`, `Tutup`, pagination, empty states).
- Wave 2: dashboard, transactions, products, customers.
- Wave 3: settings, setup wizard, auth/profile.
- Wave 4: remaining pages as follow-up; document untranslated pages.

**Acceptance:**
- Wave 1–3 pages contain no hardcoded common action labels.
- `id.json` and `en.json` stay key-for-key aligned.
- Language switch still updates all migrated strings.
- `npm run lint`, `npm run test`, `npm run build` pass.

---

## R7 — Page Decomposition

**Goal:** Reduce oversized pages by responsibility, without changing behavior.

**Targets:**
| File | Current lines | Split into |
|---|---:|---|
| `Pages/Dashboard/Transactions/Index.jsx` | 2261 | `hooks/usePosCart`, `hooks/usePosPricing`, `hooks/useOfflineSync`; `Components/POS/PosCartTable`, `PosPaymentSection`, `PosSplitTender`, `PosMobileCart`, `PosShortcutModal` |
| `Pages/Dashboard/Reports/Insights.jsx` | 1311 | tab sections, chart components, table sections, filter bar |
| `Pages/Dashboard/Transactions/Print.jsx` | 1046 | `hooks/useReceiptPrint`, `Components/Receipt/PrintToolbar`, `PrintInvoiceTable`, `PrintPaymentModal`; keep print/ESC-POS logic isolated |
| `Pages/Dashboard/Products/Edit.jsx` | 960 | shared `Components/Products/ProductForm` used by Create/Edit; sections for pricing, stock, units, components, modifiers |
| `Pages/Setup/Wizard.jsx` | 920 | `Setup/Steps/StoreStep`, `BranchStep`, `AccountStep`, `CategoryStep`; keep validation orchestration in the page |
| `Pages/Dashboard/Products/Create.jsx` | 919 | same shared `ProductForm` as Edit |
| `Pages/Dashboard/PricingRules/Form.jsx` | 791 | `PricingRuleBasicSection`, `QtyBreakSection`, `BundleSection`, `BuyGetSection`, `PreviewSection` |
| `Pages/Dashboard/DineIn/Tables/Index.jsx` | 723 | `Components/DineIn/FloorMap`, `TableFilters`, `TableFormModal` |
| `Pages/Dashboard/Transactions/History.jsx` | 709 | `HistoryFilters`, `HistoryTable`, `HistoryMobileList`, `PaymentConfirmModal` |

**Rules:**
- Move code, do not rewrite behavior.
- Keep prop names and Inertia responses unchanged.
- Shared form between Products Create/Edit must preserve `_method`, page-prop errors, `transform()`, and stock visibility differences.
- Print/ESC-POS code may stay in dedicated modules but must not leak focus/overlay primitives into print markup.
- Each extracted component gets a clear name and no cross-page imports.

**Acceptance:**
- No page over 700 lines except documented print-only exceptions.
- Extracted components are under `Components/<Domain>` and do not import pages.
- Behavior spot checks for POS checkout, product create/edit, setup wizard, pricing rule save/preview, table drag/drop, transaction history payment.
- `npm run lint`, `npm run test`, `npm run build` pass; run PHPUnit only if backend files change.

---

## R8 — Guardrails and Documentation

**Files:**
- `resources/js/architecture.test.js`
- `docs/adr/0004-frontend-ui-structure.md`
- `docs/superpowers/plans/2026-11-29-frontend-component-completion.md`
- This plan.

**Steps:**
- [ ] Extend architecture tests:
  - No `<h1>` in `Pages/Dashboard`, `Pages/Auth`, `Pages/Profile`, `Pages/Setup`; allow `Welcome` and `Error`.
  - No local formatter definitions outside `Utils/format.js`.
  - No local `statusBadge`/`STATUS_CONFIG` outside `Utils/status.js`.
  - No raw `<input>`, `<select>`, `<textarea>`, or `<button>` outside `Components/UI` with documented exceptions.
  - No legacy `Components/Dashboard` or Breeze imports.
- [ ] Update ADR with `Badge`, `Utils/status.js`, `Components/Reports/SummaryCard`, `PageHeader` adoption, and lint `--max-warnings=0`.
- [ ] Update the completion plan to mark P7/P8 complete and point to this plan for residuals.
- [ ] Record accepted exceptions in the ADR: print-only markup, WebUSB/ESC-POS, popup print, camera mount, SVG floor map, custom keypad, and the six scanner false positives.
- [ ] Final verification: `npm run lint`, `npm run test`, `npm run build`; `vendor/bin/phpunit` only if backend changed.
- [ ] Report commit groups and verification results. Do not push.

**Acceptance:**
- Architecture tests pass and fail on new violations.
- ADR matches the actual component set.
- No stale plan claims.
- Final commands are green.

---

## Accepted Exceptions

These are intentionally not migrated and must remain isolated:

- Print-only markup: `Components/Receipt/ThermalReceipt.jsx`, `Components/Receipt/ShippingLabel.jsx`, print blocks in Receivables/Payables, `Transactions/Print.jsx` invoice table.
- Device/browser APIs: WebUSB/ESC-POS, `window.open` + `document.write`, `window.print()`, `html5-qrcode` camera mount.
- SVG floor map in `Pages/Dashboard/DineIn/Tables/Index.jsx`.
- Custom numeric keypad in `Components/POS/NumpadModal.jsx`.
- Native date-picker internals inside `UI/DateInput`/`UI/DateTimeInput`.
- Marketing/error hero headings in `Pages/Welcome.jsx` and `Pages/Error.jsx`.

---

## Verification Matrix

| Phase | Lint | Vitest | Build | PHPUnit |
|---|---|---|---|---|
| R1 | required | required | required | no |
| R2 | required | required | required | no |
| R3 | required | required | required | no |
| R4 | required, 0 warnings | required | required | no |
| R5 | required | required | required | no |
| R6 | required | required | required | no |
| R7 | required | required | required | only if backend touched |
| R8 | required | required | required | only if backend touched |

---

## Suggested Execution Order

R0 → R1 → R2 → R3 → R4 → R5 → R6 → R7 → R8.

R2 and R3 can run in parallel only after R1 because both touch page headers and card layouts. R4 should run after R1–R3 to avoid fixing warnings in code that is about to move. R7 should run after R2/R3 to avoid moving duplicated helpers. R6 can run in parallel with R7 only for disjoint files.
---

## Execution Record (2026-11-29)

R0–R8 are implemented. R0 produced `3db73ce` and `19ff486`; later phases remain uncommitted in the working tree.

- R0: baseline verified; three-commit history reduced to the runtime migration commit plus the docs commit.
- R1: all route pages use `PageHeader`, except Welcome/Error and the static Public marketing pages.
- R2: `Badge`, `Utils/status.js`, and `Utils/format.js` are the only status/formatter sources.
- R3: shared reports summary card; compatible cards use `UI/Card`, `UI/StatCard`, or `UI/EmptyState`.
- R4: `npm run lint` uses `--max-warnings=0` and passes.
- R5: accessible labels added for radios, modifier groups, product search, and icon buttons.
- R6: common action labels migrated for app chrome, dashboard, transactions, products, customers, settings, setup, and auth/profile. Remaining pages are wave 4 follow-up.
- R7: all previously oversized pages are below 700 lines through hooks and focused components.
- R8: architecture tests expanded to 16 checks; ADR and plans updated.

Final verification must be rerun after this record: `npm run lint`, `npm run test`, `npm run build`.
