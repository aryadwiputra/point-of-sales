# Frontend Component Completion Plan

> **For agentic workers:** Use subagent-driven development for file groups that do not overlap, then review each group centrally. This plan is executed phase by phase. Do not commit or push unless the user explicitly requests it; stage explicit paths only.

**Goal:** Finish the migration so every interactive surface and data display uses the shared UI layer, the legacy Dashboard primitives and Breeze island are removed, and architecture tests prevent regressions.

**Architecture:** `Components/UI` is the only presentational primitive layer. `Components/App` owns application chrome. Domain folders (`POS`, `DineIn`, `Kitchen`, `Receipt`, `Barcode`, `Brand`) own domain composition. `Layouts` are page shells. `Pages` compose components and page-level state only. Print-only markup, camera mounts, WebUSB/ESC-POS, SVG floor maps, and third-party widgets remain deliberate exceptions, but their surrounding controls still use UI primitives.

**Tech Stack:** React 19, Inertia 3, JavaScript/JSX, Tailwind 3, Headless UI 2, Tabler Icons, Vitest 2, Testing Library, ESLint 8, Prettier.

**Spec:** `docs/adr/0004-frontend-ui-structure.md` and the frontend audit recorded on 2026-11-29.

---

## Current State (after P0)

Baseline commits on `main` (local, not pushed):

- `5825527 feat(ui): add shared component primitives and test tooling`
- `9e1919f refactor(ui): migrate first form wave to shared field primitives`
- `f0eb7f8 refactor(ui): standardize modals and selects across dashboard pages`

P0 completed in the working tree (not committed):

- `Components/App` created; 9 chrome files moved out of `Components/Dashboard`.
- Dead files deleted: `Pages/Dashboard.jsx`, `POS/{index,PaymentPanel,SearchBar,BarcodeScanner,CartPanel}`, `Dashboard/{Header,Skeleton,ImportButton,Barcode,Card,Widget}`, root `Components/Checkbox`.
- `Dashboard/Pagination` hook-order bug fixed.
- New primitives: `SearchInput`, `PageHeader`, `Card`, `EmptyState`, `StatCard`, `Switch`, `Drawer`, `PromptDialog`, `Fieldset`, `Repeater`, `Combobox`, `Table`.
- New tests: `Components/UI/Primitives.test.jsx` (8), `resources/js/architecture.test.js` (5).
- Verification: targeted Vitest 28 passed; lint 0 errors / 1 pre-existing warning; build passed. Full `npm run test` still needs re-running after P0 additions.

Current remaining raw markup (source occurrences, excluding `Components/UI` and tests): 164 `<input>`, 18 `<textarea>`, 298 `<button>`, 185 `<label>`. There are 0 raw `<select>` outside `UI/Select`. Legacy usage: `Dashboard/Button` 40 files, `Dashboard/Input|TextArea|InputSelect|Checkbox` 23 files, `Dashboard/Table` 32 files, `Dashboard/Modal` 5 DineIn components. Raw modal shells: 14 occurrences. Native confirm/prompt/alert: 12 files.

Unrelated uncommitted backend fix remains: `app/Services/PriceListService.php` and `tests/Feature/Pricing/CompositePricingTest.php`. Leave it untouched unless working on that fix.

---

## Follow-up consistency pass (2026-11-29, working tree)

Completed after the phase migrations:

- Added `UI/DateInput`, `UI/DateTimeInput`, and `UI/Radio`.
- Migrated every native `type="date"` / `type="datetime-local"` control to `DateInput`/`DateTimeInput` (16 files) and every native radio to `UI/Radio` (Products Create/Edit, POS/ModifierModal).
- Removed icons from all 38 page `<h1>` headings and normalized the heading typography; headings are text-only in `UI/PageHeader` and pages.
- Wrapped remaining bare filters and form fields in `UI/Field` across filter bars and forms (AuditLogs, SalesReturns, PricingRules, vouchers, segments, members, CRM, cashier shifts, product searches, transactions, auth forms).
- `architecture.test.js` now also enforces: no native `<input>` outside `Components/UI`, no native date/datetime input outside the UI layer, and no icons inside `<h1>`.
- ADR 0004 updated with DateInput/DateTimeInput/Radio, `Components/App/Pagination`, and the text-only heading rule.
- Verification: `npm run test` 49 passed, `npm run lint` 0 errors (150 pre-existing warnings), `npm run build` passed (7394 modules, ~12.73s).

---

## Global Constraints

- Keep JavaScript/JSX; no TypeScript migration in this plan.
- Do not change routes, Inertia prop names, validation rules, payloads, or business behavior.
- `Components/UI` must not import `@inertiajs/react`, `axios`, `route()`, `router`, `@/Services`, `@/Pages`, or domain components. Allowed: React, Headless UI, Tabler icons, local `UI` helpers.
- UI components stay presentational: no `useForm`, no `router`, no `route()`, no SweetAlert, no toast.
- Colors only `slate`, `primary`, `success`, `warning`, `danger`.
- Controls `rounded-lg`; cards `rounded-xl`; modal `rounded-2xl`; badges `rounded-full`; no `rounded-3xl` in UI.
- Every control has a label association (`id` + `htmlFor`), and invalid controls use `aria-invalid` + `aria-describedby`.
- Icon-only controls use `IconButton` with `label` or an explicit `aria-label`.
- Destructive actions use `UI/ConfirmDialog`; text-input confirmations use `UI/PromptDialog`; side panels use `UI/Drawer`; standard dialogs use `UI/Modal`.
- Repeated rows use `Fieldset` + `Repeater`; searchable selects use `Combobox`; switches use `Switch`.
- Print-only markup may stay raw. It must be isolated from interactive controls and must not be migrated into primitives that add focus or overlay behavior.
- No new code comments.
- Verify every phase with `npm run lint`, `npm run test`, `npm run build`. Run `vendor/bin/phpunit` only when backend files change.
- Do not commit/push without explicit user approval. Stage explicit paths only, never `git add .`.
- Parallel subagents may edit disjoint files, but one orchestrator reviews and verifies before the next phase.

---

## Phase Map

| Phase | Scope | Outcome |
|---|---|---|
| P0 | Foundation and App shell | Done in working tree; needs final verification and docs |
| P1 | Forms wave 2: settings, master data, users, products | All simple forms use `Field`/controls; legacy Input/TextArea/InputSelect removed from these screens |
| P2 | Buttons and destructive actions | All page/domain actions use `UI/Button`/`IconButton`; native confirm/Swal workflows use `ConfirmDialog` |
| P3 | Modals, drawers, prompts | No raw modal shells or native prompt/alert in interactive UI; DineIn modals use `UI/Modal` |
| P4 | POS, transactions, DineIn, kitchen core | Largest pages split; dynamic rows use `Repeater`; complex widgets isolated |
| P5 | Tables, filters, search, pagination | Lists use `UI/Table`/`SearchInput`/`Pagination`; raw filter inputs removed |
| P6 | Breeze removal, auth, public layouts | No Breeze components; auth/profile/public pages use UI layer |
| P7 | Formatting, shared cards, i18n, page splits | `Utils/format.js`, shared display components, pages under control |
| P8 | Guardrails and cleanup | Legacy Dashboard primitives removed; architecture tests enforce boundaries |

Phases P1/P2 can run in parallel only for disjoint file groups. P3 depends on P2 for action buttons in modal footers. P4 depends on P1–P3 primitives. P5 depends on P2/P3. P6 is mostly independent. P7 should run after P4/P5 to avoid merge churn.

---

## P0 — Foundation and App Shell (current)

**Files:**
- Modify: `docs/adr/0004-frontend-ui-structure.md`
- Create: `docs/superpowers/plans/2026-11-29-frontend-component-completion.md`
- Verify: `resources/js/Components/UI/Primitives.test.jsx`, `resources/js/architecture.test.js`

**Acceptance:**
- App chrome lives under `Components/App`.
- Dead files stay deleted.
- New primitives compile and have tests.
- ADR documents the current primitive set and boundaries.
- Full frontend verification is green.

**Steps:**
- [x] Move chrome and update imports.
- [x] Delete dead files and fix `Pagination`.
- [x] Add primitives and tests.
- [x] Update ADR.
- [x] Replace the stale plan.
- [x] Run `npm run test`, `npm run lint`, `npm run build`; report results.
- [x] Wait for explicit approval before committing P0.

---

## P1 — Forms Wave 2

**Goal:** Remove legacy field primitives from remaining forms. Preserve every state key, nested key, error channel, and payload.

### P1a — Settings and master data

**Files:**
- `Pages/Dashboard/Categories/{Create,Edit}.jsx`
- `Pages/Dashboard/Suppliers/Index.jsx`
- `Pages/Dashboard/Settings/{Units,Warehouses,Store,Target,Payment,Loyalty,Whatsapp,Printer,PriceLists,PriceListItems}.jsx`
- `Pages/Dashboard/Settings/Outlets/Index.jsx`
- `Pages/Dashboard/Settings/BankAccountForm.jsx`
- `Pages/Dashboard/StockOpnames/Create.jsx`
- `Pages/Dashboard/Modifiers/Index.jsx`
- `Pages/Dashboard/Roles/Index.jsx`
- `Pages/Dashboard/Kitchen/Stations/Index.jsx`
- `Pages/Dashboard/DineIn/{Areas,Tables}/Index.jsx`

**Rules:**
- Replace `Dashboard/Input`, `TextArea`, `Checkbox` with `UI/Field` + `UI/Input`/`Textarea`/`Checkbox`.
- Use `UI/Switch` for binary settings where the current UI is a checkbox styled as a toggle.
- Use `UI/Fieldset` for grouped controls, `UI/Repeater` for dynamic tier/row lists.
- Keep `usePage().props.errors` vs `useForm().errors` exactly as-is. Do not unify error sources.
- Preserve `_method`, `route()` names, `router` calls, `useState` error handling, and `transform()`.
- Replace raw submit/cancel buttons with `UI/Button`; action buttons may wait for P2 if the file is otherwise large.
- Fix `Dashboard/Input` `error=` vs `errors=` mismatches in `DineIn/Areas` and `DineIn/Tables`.

**Acceptance:** No `Components/Dashboard/Input|TextArea|Checkbox` imports remain in these files. Every field has a label association. Lint/test/build pass.

### P1b — Products and users

**Files:**
- `Pages/Dashboard/Products/{Create,Edit}.jsx`
- `Pages/Dashboard/Users/{Create,Edit}.jsx`
- `Components/Dashboard/ModifierSelector.jsx`

**Rules:**
- Replace legacy `InputSelect` with `UI/Combobox` for searchable category/unit/component/product selection. Keep option keys (`id`, `code`, `name`) and selected values unchanged.
- Keep `ModifierSelector` behavior; migrate its internal checkbox/number/label markup to UI primitives.
- Convert `units[]` and `components[]` rows to `Fieldset`/`Repeater` while preserving `units.${index}.*` and `components.${index}.*` error keys.
- Preserve tax radio group as native radios unless a `UI/Radio` primitive is added first. If added, include tests.
- Preserve `usePage().props.errors`, `is_composite`, `track_stock`, `modifier_overrides`, `transform()`, and `_method`.
- Convert `outlets[]`/`roles[]` checkbox groups to `Fieldset` + `Checkbox`; keep the array values.

**Acceptance:** No legacy `Input`/`InputSelect` imports in these files. Dynamic rows keep exact keys. Lint/test/build pass.

---

## P2 — Buttons and Destructive Actions

**Goal:** Every page/domain action uses `UI/Button` or `IconButton`. Destructive actions use `ConfirmDialog`, never `window.confirm` or SweetAlert.

**Files (groups):**
- Listing pages: `Products/Index`, `Customers/Index`, `Categories/Index`, `Users/Index`, `Roles/Index`, `CustomerVouchers/Index`, `CustomerSegments/Index`, `CrmCampaigns/Index`, `PricingRules/Index`, `PurchaseOrders/Index`, `SupplierReturns/Index`, `StockOpnames/Index`, `GoodsReceivings/Index`.
- Detail/action pages: `PurchaseOrders/Show`, `SupplierReturns/Show`, `StockTransfers/Show`, `StockOpnames/Show`, `SalesReturns/Form`, `CrmCampaigns/Show`, `CustomerSegments/Show`, `DiscountApprovals`, `DineIn/Orders/Index`.
- Settings/destructive pages: `Settings/{Units,Warehouses,BankAccounts,PriceLists,PriceListItems,Outlets/Index}`, `Suppliers/Index`, `Kitchen/Stations/Index`, `Modifiers/Index`, `DineIn/{Areas,Tables}/Index`, `HeldTransactions`, `BillDrawer`.
- DineIn modals: `OpenTableModal`, `MergeTableModal`, `MoveTableModal`, `SplitBillModal`, `SettleBillModal`.

**Rules:**
- Replace `Dashboard/Button` with `UI/Button`/`IconButton`; use `variant`/`size`/`loading`, not raw `bg-*` classes.
- Links that look like buttons use `UI/Button as={Link}` or a styled `Link`; do not use `Dashboard/Button type="link"`/`type="edit"`.
- Add `label` to every icon-only action.
- Replace `window.confirm`, bare `confirm`, `Swal.fire`, and `Dashboard/Button type="delete"` workflows with `ConfirmDialog` and explicit target state.
- Replace `prompt()` with `PromptDialog`; replace clipboard `alert()` with `react-hot-toast`.
- Keep route names, method spoofing, payloads, toasts, and `preserveScroll`.
- After all consumers move, delete `Components/Dashboard/Button.jsx` and add an architecture test that it stays absent.

**Acceptance:** No `Components/Dashboard/Button` imports. No native confirm/prompt/alert in non-print UI. Icon-only buttons have labels. Lint/test/build pass.

---

## P3 — Modals, Drawers, Prompts

**Goal:** One dialog system. No raw modal shells.

**Files:**
- `Components/DineIn/{OpenTableModal,MergeTableModal,MoveTableModal,SettleBillModal,SplitBillModal}.jsx`
- `Components/POS/{AddCustomerModal,ModifierModal,NumpadModal,CustomerHistoryPanel}.jsx`
- `Components/Barcode/BarcodePrintModal.jsx`
- `Components/DineIn/BillDrawer.jsx`
- `Pages/Dashboard/Transactions/{Index,History,Print}.jsx` (footer buttons and guards only; full split in P4)

**Rules:**
- Replace `Dashboard/Modal` (`show`/`maxWidth`) with `UI/Modal` (`open`/`size`).
- Replace raw `fixed inset-0` shells with `UI/Modal`; use `UI/Drawer` for `BillDrawer`.
- Keep submit buttons inside forms or use `form="id"` when moving them to `footer`.
- Wire `processing`/`isConfirming` guards to `onClose`, backdrop, and X.
- Use `initialFocus` only where an input must receive focus; otherwise remove `autoFocus`.
- Preserve print CSS; add `className="print:hidden"` to modals opened from print pages.
- Replace prompt-based void/rejection flows with `PromptDialog`; keep optional reasons optional.
- `BarcodePrintModal` keeps `window.open`/`document.write` print logic; only its shell and controls move.
- `NumpadModal` may remain a custom keypad, but its shell uses `UI/Modal` and buttons use `UI/Button`.

**Acceptance:** No `Components/Dashboard/Modal`; no raw `fixed inset-0` in interactive UI (layouts and print overlays excepted). Dialog focus/Escape/backdrop behavior consistent. Lint/test/build pass.

---

## P4 — POS, Transactions, DineIn, Kitchen Core

**Goal:** Migrate the largest interactive surfaces and split oversized files without changing behavior.

**Files and splits:**
- `Pages/Dashboard/Transactions/Index.jsx` (2265 lines): split cart rows, split-tender repeater, quick-cash grid, order-type control, shortcuts modal, and totals into `Pages/Dashboard/Transactions/Partials/` or `Components/POS/Transactions/`.
- `Pages/Dashboard/Transactions/Print.jsx` (1052): isolate print/ESC-POS/WebUSB helpers; keep print markup raw.
- `Pages/Dashboard/Transactions/History.jsx` (751): shared transaction list/table and payment confirmation with Print.
- `Pages/Dashboard/DineIn/Tables/Index.jsx` (718): isolate SVG floor map; migrate form/filter controls.
- `Components/DineIn/SettleBillModal.jsx`: tender rows via `Repeater`; controls via UI.
- `Components/POS/{CustomerSelect,TableSelector,HeldTransactions,ProductGrid}.jsx`
- `Pages/Dashboard/Kitchen/{Index,Stations/Index}.jsx`
- `Components/Kitchen/{TicketCard,StationTabs}.jsx`

**Rules:**
- Use `Repeater` for tender rows, but keep per-row method/amount/bank logic in a local row component.
- Use `Combobox` for customer/product search where the current custom combobox has no rich rows; keep keyboard behavior and `Services/http` calls outside UI.
- Replace raw inputs/buttons/labels; add `aria-label` to icon-only controls.
- Keep camera mount (`html5-qrcode`), WebUSB/ESC-POS, print popup, QRIS polling, and SVG drag/drop logic intact.
- Keep offline sync, `client_uuid`, pricing preview, and cart state unchanged.
- Add focused tests for extracted pure helpers (totals, tender validation, quick cash) using Vitest.

**Acceptance:** No raw form controls in these files except documented print/camera/SVG exceptions. Largest files reduced and helpers tested. Lint/test/build pass.

---

## P5 — Tables, Filters, Search, Pagination

**Goal:** All list screens use shared data-display components.

**Files:**
- All files importing `Components/Dashboard/Table`: 32 files across `Pages/Dashboard/{AuditLogs,CashierShifts,Categories,CrmCampaigns,CrmReminders,CustomerSegments,Customers,CustomerVouchers,DineIn,GoodsReceivings,Members,PricingRules,Products,PurchaseOrders,Reports,SalesReturns,StockMutations,StockOpnames,StockTransfers,SupplierReturns,Transactions,Users}`.
- `Components/Dashboard/{Search,Pagination}.jsx` consumers.
- `Pages/Dashboard/Receivables/Index.jsx` raw pagination and `fetch()`.

**Rules:**
- Replace `Dashboard/Table` with `UI/Table` (`Card`, `Thead`, `Tbody`, `Tr`, `Th`, `Td`, `Empty`).
- Replace raw filter inputs with `UI/SearchInput`/`Input` and `Field`; keep query params, debounce, and `router.get` calls.
- Replace `Dashboard/Search` with `SearchInput` or a page-level input; remove `useForm().get` from presentational components.
- Keep `Dashboard/Pagination` until it is wrapped/replaced by `UI/Pagination`; if replaced, preserve `per_page` behavior and links.
- Convert `Receivables/Index` to Inertia router calls and shared pagination; remove `dangerouslySetInnerHTML`.
- Raw `<table>` used only for print or invoice layout may remain.

**Acceptance:** No `Dashboard/Table` or `Dashboard/Search` imports. No raw filter input without label. `Receivables/Index` uses no raw `fetch`/pagination. Lint/test/build pass.

---

## P6 — Breeze Removal, Auth, Public Layouts

**Goal:** Remove the Breeze island and unify auth/public shells.

**Files:**
- `Pages/Profile/Edit.jsx`, `Pages/Profile/Partials/{UpdateProfileInformationForm,UpdatePasswordForm,DeleteUserForm}.jsx`
- `Pages/Auth/ResetPassword.jsx`
- `Layouts/{AuthenticatedLayout,GuestLayout}.jsx`
- Root Breeze components: `ApplicationLogo`, `DangerButton`, `Dropdown`, `InputError`, `InputLabel`, `Modal`, `NavLink`, `PrimaryButton`, `ResponsiveNavLink`, `SecondaryButton`, `TextInput`
- `Pages/Auth/{Login,Register,ForgotPassword,ConfirmPassword}.jsx`
- `Pages/Public/{TransactionDetail,DineMenu,DineOrderStatus}.jsx`
- Create `Layouts/AuthLayout.jsx` or reuse `PublicLayout` for public/auth pages.

**Rules:**
- Migrate Profile forms to `DashboardLayout` + `Field`/`Button`/`ConfirmDialog` for account deletion.
- Replace ResetPassword Breeze fields with UI primitives and a public/auth shell.
- Replace `Public/TransactionDetail` `GuestLayout` with `PublicLayout`.
- Migrate `Public/DineMenu` native `<dialog>`, daisyUI classes, raw buttons/textarea to `UI/Modal`, `UI/Textarea`, `UI/Button`; keep ordering logic and `ModifierModal` behavior.
- Delete Breeze components and layouts after no imports remain.
- Add architecture tests for deleted Breeze files and allowed layout imports.

**Acceptance:** No Breeze component imports. Profile uses dashboard shell. Public/auth pages use shared primitives. Lint/test/build pass.

---

## P7 — Formatting, Shared Display, i18n, Page Splits

**Status:** foundation complete. `Utils/format.js` and its tests exist and are adopted in the finance and transaction history pages. Remaining page-local formatters, shared status badges, i18n, and page splits are follow-up work tracked below; they do not block the primitive migration.

**Goal:** Remove duplicated presentation helpers and finish page decomposition.

**Files:**
- [x] Create `resources/js/Utils/format.js` with `formatCurrency`, `formatNumber`, `formatDate`, `formatDateTime`, `formatTime`.
- [x] Add `Utils/format.test.js`.
- [x] Adopt the utility in `Receivables/Show`, `CashierShifts/Show`, and `Transactions/History`.
- Create `Components/UI/StatusBadge` or `Components/App/StatusBadge` if status mapping is shared.
- Replace local formatters in pages (25 `formatCurrency`, 21 `formatDateTime`, 11 `formatDate`, 13 `statusBadge` definitions).
- Replace local `SummaryCard`/`StatCard`/`MetricCard`/`InfoCard`/`EmptyState` with `Card`/`StatCard`/`EmptyState`.
- Split remaining files over 700 lines: `Reports/Insights`, `Setup/Wizard`, `Products/Edit`, `Products/Create`, `PricingRules/Form`, `DineIn/Tables` (if not fully split in P4).
- Optional i18n wave: move high-traffic dashboard strings to `useTranslation`; do not attempt all 122 files in one pass.

**Rules:**
- Formatting output must match existing `id-ID` behavior.
- `statusBadge` mapping stays behavior-identical.
- No page-local formatter or card primitive after migration.
- Split by responsibility: filters, table, form sections, summary, modal, print.
- Keep prop names and Inertia responses unchanged.

**Acceptance:** No duplicated formatter definitions outside `Utils/format.js`. No local SummaryCard/EmptyState duplicates. Pages over 700 lines reduced or explicitly justified. Lint/test/build pass.

---

## P8 — Guardrails and Cleanup

**Goal:** Remove legacy primitives and lock the architecture.

**Files:**
- Delete remaining legacy `Components/Dashboard` primitives once unused: `Input`, `TextArea`, `InputSelect`, `Checkbox`, `Button`, `Modal`, `Table`, `Search`, `Pagination`.
- Keep `Components/Dashboard` only if it still contains domain UI; otherwise remove the folder.
- Extend `resources/js/architecture.test.js`:
  - Only `Components/UI` may define form controls/modals/tables.
  - `Components/UI` import allowlist.
  - `Components/App` must not import `Pages`.
  - No legacy `Dashboard/*` primitive imports.
  - No Breeze component imports.
  - No raw `<select>` in `Pages` and `Components`.
  - No `fixed inset-0` outside approved files.
  - No `window.confirm`/`prompt`/`alert` outside approved print exceptions.
- Update `docs/adr/0004-frontend-ui-structure.md` and `docs/architecture-overview.md`.
- Run final verification: `npm run lint`, `npm run test`, `npm run build`; `vendor/bin/phpunit` if backend-adjacent files changed.
- Report changed files, remaining exceptions, and verification output. Do not push.

**Acceptance:** Legacy primitives gone; architecture tests enforce boundaries; docs match the code; verification green.

---

## Verification Commands

```bash
npm run lint
npm run test
npm run build
vendor/bin/phpunit   # only when backend files are touched
```

Local `php artisan test` is broken by the environment wrapper; use `vendor/bin/phpunit`.

## Known Exceptions

These remain intentionally outside the primitive layer:

- `Receipt/ThermalReceipt`, `Receipt/ShippingLabel`, `Barcode/BarcodeLabel`: print-only markup and inline print CSS.
- `Transactions/Print`: `window.open`/`document.write`, ESC/POS WebUSB, QRIS polling, print-only invoice table.
- `BarcodePrintModal`: popup print and print CSS; shell/controls still migrate.
- `POS/BarcodeScanner`: camera mount id and fullscreen overlay.
- `DineIn/Tables` SVG floor map: drag/drop `<g role="button">`.
- `Public/DineMenu` ordering logic: migrate shell/controls, keep domain behavior.
- Backend API contract, routes, permissions, validation, and payload shapes.

## Risks

- Migrating a field can silently drop server errors when the error source is changed. Keep `useForm().errors` vs `usePage().props.errors` per file.
- Moving footer buttons outside forms breaks submit. Keep the form or use `form="id"`.
- `UI/Modal` uses Headless UI focus management; `autoFocus` can be stolen. Use `initialFocus`.
- Splitting large pages can change closure state. Extract pure helpers first, then components with explicit props.
- Parallel subagents can conflict on shared files. Assign disjoint file groups and review centrally.
---

## Completion Status (2026-11-29)

P0–P8 are complete. The residual consistency pass is recorded in `docs/superpowers/plans/2026-11-29-frontend-remaining-findings.md`: PageHeader adoption, shared formatters/status/badges, report cards, lint zero-warning policy, accessibility fixes, i18n wave 1–3, page decomposition, and expanded architecture tests. Accepted print/device exceptions remain unchanged.
