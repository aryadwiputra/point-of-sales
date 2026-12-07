# Fase 7 — Mobile Document Lists

**Status:** Approved for implementation on 2026-12-07.

**Goal:** Give the remaining operational document lists a phone layout (≤640 px) while keeping the desktop tables unchanged. Follow the existing Payables and POS-history pattern: table at `sm` and above, card list below.

**Builds on:** the Payables mobile cards, `Components/POS/HistoryMobileList.tsx`, and the fase 6 text/i18n rules.

## 1. Decisions

| Topic | Decision |
|---|---|
| Breakpoint | `sm` (640 px). Desktop table gets `hidden sm:block`; card list gets `sm:hidden`. |
| Card shell | One `Link` per row to the detail page, `rounded-xl border bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900`. |
| Card content | Header: document/code + status badge (when present). Meta grid: party, date, item count/creator/receiver. Amount block for finance/sales documents. |
| Actions | Lists only expose “view detail”; the whole card navigates. Detail pages keep their own action buttons. |
| Empty state | Card list mirrors the table empty copy using the same i18n key; no new icon imports where avoidable. |
| Desktop | Existing table markup, columns, filters, and pagination stay unchanged. |
| Loop shadowing | Rename `transfers.data.map((t) => …)` to `transfer` before adding `t()` calls inside the card. |
| i18n | Any label used by the new cards already exists from fase 4–6; add keys only if a field label is missing, in both locale files. |
| Scope | Frontend only; no route, payload, or business behavior changes. |

**Non-goals:** POS (already mobile-first), Products/Customers (already card views), dashboards, stock mutation/audit/cashier-shift lists, pagination redesign.

## 2. Pages and card fields

| Page | Title | Meta | Status/amount |
|---|---|---|---|
| `PurchaseOrders/Index` | document number + created date | supplier, item count, created by | status badge |
| `GoodsReceivings/Index` | document number | PO reference, supplier, received date, received by | — |
| `SupplierReturns/Index` | document number + returned/created date | supplier, item count, created by | status badge |
| `SalesReturns/Index` | return code + created date | invoice, customer, method | amount + status badge |
| `Receivables/Index` (list tab) | invoice + POS ref | customer, due date | total, remaining, status badge |
| `StockOpnames/Index` | session code + notes | item count, creator, finalized at | status badge |
| `StockTransfers/Index` | document number + created date | source → destination, item count | status badge |

## 3. Acceptance

- At 390 px wide each in-scope page shows a vertical card list, no page-level horizontal overflow, and each card opens its detail page.
- At ≥640 px the existing table renders unchanged (same columns, filters, pagination).
- Empty result renders the card-list empty state with the existing copy.
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 warnings.
- `npx vitest run --passWithNoTests` → all tests pass, including the Indonesian-literal guard.
- `PUPPETEER_SKIP_DOWNLOAD=true npm run build` → succeeds.
- Browser screenshots at 390 px for all seven pages plus one desktop check per page family.
