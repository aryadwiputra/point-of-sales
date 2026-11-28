# F&B Phase B — Table Sessions and Bills

**Status:** Design approved in brainstorming on 2026-11-25. Implementation plan not yet written.

**Goal:** Turn dine-in into a real F&B table lifecycle: tables become occupied by a session, orders accumulate into one or more bills, staff can add rounds, void items, move/merge tables, split a bill by item, and settle each bill into exactly one Transaction when the guest pays.

**Builds on:** `docs/superpowers/specs/2026-11-25-fnb-menu-modifiers-design.md` (Phase A).

## 1. Decisions

| Topic | Decision |
|---|---|
| Stock and revenue timing | Stock leaves inventory when the kitchen accepts an order. The Transaction (revenue, profit, invoice) is created only when a bill is settled. |
| Session start | Staff can open a table manually; a session also opens automatically when the first QR order is accepted. |
| Scope | Sessions/occupancy, open bill, staff rounds, void, move table, merge tables, split bill by item. |
| Split semantics | Selected items move to a new bill in the same session. Each bill settles separately. |
| Table statuses | Available / occupied only. No reservation or cleaning state. |
| Payment | All POS methods: cash, bank transfer, gateway (Midtrans/Xendit/QRIS), split tender (max 2), pay later. |
| Discounts | Manual discount with existing approval threshold, voucher, and member points. |
| Permissions | New `dine-bills-access` and `dine-bills-process`; cashier, manager, super-admin. |
| Bill UI | The floor plan is the center; POS gains a table mode for adding rounds. |

**Data structure:** Session → Bills → Orders (rounds) → Items. Items belong to bills; orders are submission batches.

## 2. Data model

All migrations are additive and run after the Phase A migrations.

### 2.1 `dine_sessions` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `dine_table_id` | foreignId, restrictOnDelete | Deleting a table with any session is blocked by the controller. |
| `status` | string(16), default `open` | `open`, `closed`. |
| `guest_count` | unsignedSmallInteger, nullable | Optional. |
| `opened_by` | foreignId users, nullable, nullOnDelete | |
| `opened_at` | timestamp | |
| `closed_at` | timestamp, nullable | |
| `merged_into_session_id` | foreignId self, nullable, nullOnDelete | Set when the session was merged into another. |
| `notes` | string(500), nullable | |
| timestamps | | |

Indexes: `(dine_table_id, status)`, `status`.

Invariant: at most one `open` session per table. Enforced in the service by locking the `dine_tables` row (`lockForUpdate`) before checking; no partial unique index because SQLite and MySQL differ.

### 2.2 `dine_bills` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `dine_session_id` | foreignId, cascadeOnDelete | |
| `sequence` | unsignedSmallInteger | 1, 2, 3 … within the session. |
| `status` | string(20), default `open` | `open`, `pending_approval`, `settled`, `void`. |
| `customer_id` | foreignId customers, nullable, nullOnDelete | Member attached before or at settlement. |
| `subtotal` | bigInteger, default 0 | Sum of active item prices. |
| `discount_total` | bigInteger, default 0 | Voucher + points + manual discount, stored at settlement. |
| `tax_total` | bigInteger, default 0 | Stored at settlement. |
| `grand_total` | bigInteger, default 0 | Stored at settlement; pre-settlement it is the estimated total. |
| `transaction_id` | foreignId transactions, nullable, unique, nullOnDelete | Authoritative link to the settled/approval Transaction. |
| `settled_at` | timestamp, nullable | |
| `created_by` | foreignId users, nullable, nullOnDelete | |
| timestamps | | |

Unique: `(dine_session_id, sequence)`.

**Design note:** the bill holds the only link to the Transaction. `transactions` gets no `dine_bill_id` column, avoiding a circular foreign key and dual ownership.

### 2.3 `dine_order_item_batch_allocations` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `dine_order_item_id` | foreignId, cascadeOnDelete | |
| `product_batch_id` | foreignId, cascadeOnDelete | |
| `qty` | integer | Base units taken from that batch. |
| timestamps | | |

Replaces the Phase A behaviour where dine-in batch allocations were written to `transaction_detail_batch_allocations`, since accept no longer creates a Transaction.

### 2.4 `dine_orders` (modified)

| Column | Type | Notes |
|---|---|---|
| `dine_session_id` | foreignId, nullable, nullOnDelete | Null until accept for QR orders; set immediately for staff rounds. |
| `source` | string(10), default `qr` | `qr` or `staff`. |

`transaction_id` is retained for historical rows only. The new flow never writes it.

### 2.5 `dine_order_items` (modified)

| Column | Type | Notes |
|---|---|---|
| `dine_bill_id` | foreignId, nullable, nullOnDelete | Bill ownership. Null only for submitted orders not yet accepted. |
| `unit_cost` | bigInteger, default 0 | Snapshot of cost per sold unit (including unit conversion, or the composite component cost). |
| `tax_type` | string(20), nullable | Snapshot of the product tax type. |
| `tax_rate` | decimal(5,2), default 0 | Snapshot of the product tax rate. |
| `voided_at` | timestamp, nullable | |
| `voided_by` | foreignId users, nullable, nullOnDelete | |
| `void_reason` | string(255), nullable | |

Index: `dine_bill_id`.

### 2.6 Unchanged

- `dine_tables` gets no status column; occupancy is derived from open sessions.
- `dine_order_items.price`, `qty`, `note`, and modifier snapshot tables are unchanged.
- `transactions` schema is unchanged; `order_type = in_store` is used at settlement.

## 3. Lifecycle rules

### 3.1 Opening and closing a session

- Open requires permission `dine-bills-process`, an active table, and no existing open session.
- `guest_count` and `notes` are optional.
- Closing a session manually is allowed only when it has no `open` or `pending_approval` bills and no active items.
- A session closes automatically when its last open/pending bill becomes settled or void.
- Deleting a table is blocked while any `open` session exists for it.

### 3.2 QR order submission

- Public submission keeps its current validation and pricing, including modifiers.
- If the table has an open session, `dine_session_id` is set at submission; otherwise it stays null.
- Reject keeps current behaviour: no session, bill, or stock change.
- No Transaction is created anywhere in this flow.

### 3.3 Accepting a QR order

Inside one DB transaction:

1. Require an open cashier shift and an outlet matching the table's area outlet.
2. Lock the order; lock the table row; ensure an open session exists, creating one when needed (opened by the accepting cashier). If the order already points at a session that has since closed, a new session is created.
3. Target bill = oldest `open` bill in the session; if none, create the next sequence as `open`.
4. For each item: snapshot `unit_cost`, `tax_type`, `tax_rate`; set `dine_bill_id`; deduct stock and write mutations and batch allocations exactly as Phase A does today, but through the new allocation table.
5. Set order `accepted`, `cashier_id`, and keep `source = qr`.
6. Recompute bill totals.
7. Write no Transaction, no TransactionDetail, and no profit rows.

Insufficient stock aborts the whole accept; the order remains `submitted`.

### 3.4 Staff round from POS

- POS table mode uses the normal cashier cart (`transactions.addToCart`), including modifiers and notes.
- "Kirim ke Meja" submits the active cart to a chosen open bill.
- The server loads the active carts with modifiers, prices them with `PricingService::previewCart`, validates stock, and inside one transaction creates an order with `source = staff` and status `accepted`, its items (snapshots and `dine_bill_id`), stock mutations, and batch allocations. The carts are deleted afterwards.
- Requires an open shift and outlet match. Creating the session/bill follows the same rules as QR accept when the table is not yet occupied; if the session has no open bill, the next sequence is created.
- If the session has multiple open bills, the client sends the target bill id; otherwise the oldest open bill is used.
- Bill totals are recomputed after the round is stored.

### 3.5 Void item

- Allowed only while the bill is `open`; reason is required.
- Locks the item, restores `product_warehouse.stock` and `products.stock` for tracked/composite items, restores batch stock from the allocation rows (non-composite tracked items only, matching Phase A), and writes an `in` stock mutation. Composite items restore each component's stock without batch rows.
- Sets `voided_at`, `voided_by`, and `void_reason`; writes an audit log entry.
- Voided items are excluded from totals and settlement.
- A bill with no active items becomes `void`; an order whose items are all voided becomes `cancelled`.
- Sessions may auto-close if the void removed the last open bill.

### 3.6 Move table

- Moves an open session to another active table in the same outlet that has no open session.
- Locking both table rows prevents two sessions landing on one table.
- No stock or money changes.

### 3.7 Merge tables

- Both sessions must be `open` in the same outlet and must not contain a `pending_approval` bill.
- All `open` bills of the source session move to the target session and receive fresh sequences after the target's highest sequence.
- Settled/void bills stay on the source session for history.
- Source session becomes `closed`, with `merged_into_session_id` pointing at the target.
- The source table becomes available.

### 3.8 Split bill

- Allowed only on an `open` bill. `pending_approval` bills cannot be split.
- Selected active items move to a new `open` bill in the same session with the next sequence.
- Both bills recompute totals. An emptied source bill becomes `void`.
- Selecting zero items is invalid; at least one item must move.

### 3.9 Settlement

Inside one DB transaction, locking the session, bill, and items:

1. Validate bill is `open`, has active items, and no voided items included.
2. Require an open shift whose outlet matches the table's outlet.
3. Subtotal = Σ `price × qty` of active items. Prices are never recomputed.
4. Apply voucher, redeem points, then manual discount, using the same services and validation as POS checkout. Manual discount cannot exceed the subtotal.
5. Tax is computed from each item's `tax_type`/`tax_rate` snapshot with `TaxService`, respecting inclusive/exclusive tax, and stored in `tax_total` and the Transaction's tax fields.
6. Payment:
   - cash: amount must cover `grand_total`, change recorded;
   - bank transfer: same bank-account requirements as POS;
   - gateway: same payment-setting/gateway checks as POS, creating the payment request;
   - split tender: at most 2 tenders, mirroring POS;
   - pay later: customer required, creating the receivable exactly as POS does.
7. Create the Transaction (`order_type = in_store`, cashier, shift, warehouse, customer, totals, note) using the standard POS invoice generator, copy each active item into `transaction_details` with its modifiers and note, and create profit rows from the snapshotted `unit_cost`.
8. No stock, mutation, or batch work happens at settlement.
9. Bill becomes `settled`, `settled_at` set, `transaction_id` set. Orders become `completed` when none of their active items remain on an open bill.
10. Session closes automatically when no open/pending bills remain.

`settled` means the bill is finalized; the Transaction's `payment_status` still tracks cash/paid, gateway pending, or pay-later unpaid independently.

### 3.10 Discount approval

- If the new Transaction exceeds the configured discount threshold, the bill becomes `pending_approval`, the Transaction stays `pending_approval`, and a `DiscountApprovalLog` is written, mirroring POS.
- Approve: the Transaction is approved as today and the bill becomes `settled`, `settled_at` set; the session may close.
- Deny: bill returns to `open` with discounts cleared, `transaction_id` cleared, and totals recomputed. The denied Transaction stays as an unpaid historical record and is not reused.
- Splitting, voiding, moving, or merging a `pending_approval` bill is blocked.

## 4. Pricing and stock summary

| Event | Stock | Transaction | Profit |
|---|---|---|---|
| QR submit | none | none | none |
| Accept | deduct + batches | none | none |
| Staff round | deduct + batches | none | none |
| Void item | restore + batches | none | none |
| Move / merge / split | none | none | none |
| Settle | none | one Transaction | from `unit_cost` snapshot |
| Approval deny | none | none (old Transaction kept unpaid) | none |

- `unit_cost` is the cost of one sold unit: `buy_price × conversion_factor` for normal products, or the component cost for composites.
- Composite products always consume component stock; `track_stock = false` continues to bypass stock entirely.
- Bill `subtotal` is refreshed after accept, staff round, void, split, merge, and settlement. `discount_total`, `tax_total`, and `grand_total` are authoritative only after settlement; before that they are estimates using current snapshots.

## 5. Permissions

New permissions, seeded before the permission cache reset:

- `dine-bills-access` — view occupancy and bills.
- `dine-bills-process` — open/close, staff round, void, move, merge, split, settle.

Granted to `cashier`, `manager`, and `super-admin`. `dine-tables-*` and `dine-orders-*` remain unchanged. Accept/reject of QR orders stays under `dine-orders-access/process`. All new session and bill routes require the new permissions; services still enforce outlet and shift rules.

## 6. UI/UX

### 6.1 Floor plan (`Dashboard/DineIn/Tables/Index.jsx`)

- Server props gain per-table occupancy: session id, guest count, opened time, open bill count, and running total.
- Occupied tables show a badge with guests, duration, and total; available tables show "Buka Meja".
- Filters: area (existing) plus status (all/available/occupied).
- Clicking an occupied table opens a bill drawer; on small screens it becomes a full-height sheet.

### 6.2 Bill drawer

- Header: table, guests, duration.
- Bill list: sequence, status, item count, total. Selecting a bill shows its items with modifiers, notes, and a void action.
- Actions: Tambah Item, Pindah, Gabung, Split, Bayar.
- Split modal: item checkboxes across the selected bill, live totals.
- Merge modal: target occupied table.
- Move modal: target available table.
- Settle modal: totals, customer/voucher/points, manual discount, payment method, cash numpad, bank account, split tenders, pay later — matching POS controls.
- All actions are Inertia visits/reloads; no new realtime channel.

### 6.3 POS table mode

- A table selector appears when dine-in is enabled. Selecting a table shows a table chip and changes the cart action to "Kirim ke Meja".
- Cart, modifiers, barcode, search, held transactions, and offline queue continue to work. When multiple open bills exist, a bill picker appears before sending.
- After a successful send, the cart clears and the user is returned to the floor plan.
- The normal checkout flow is hidden while a table is selected.

### 6.4 Dine orders page

- Accept/reject stay; after accept, show a link to the session/bill instead of an invoice.
- Reject reason handling is unchanged.

## 7. Routes (conceptual)

All inside the authenticated dashboard group with the new permissions; exact names finalised in the implementation plan.

- `GET /dashboard/dine-tables` — floor plan with occupancy props.
- `POST /dashboard/dine-tables/{table}/sessions` — open table.
- `POST /dashboard/dine-sessions/{session}/close`
- `POST /dashboard/dine-sessions/{session}/move`
- `POST /dashboard/dine-sessions/{session}/merge`
- `POST /dashboard/dine-bills/{bill}/submit-cart` — staff round from POS cart.
- `DELETE /dashboard/dine-bills/{bill}/items/{item}` — void item.
- `POST /dashboard/dine-bills/{bill}/split`
- `POST /dashboard/dine-bills/{bill}/settle`

Public dine-in routes and their payloads are unchanged except for attaching `dine_session_id`.

## 8. Services

- **`DineSessionService`** — open, close, move, merge, occupancy lookup, session lock helpers.
- **`DineBillService`** — create bill with next sequence, recompute totals, split, void item, order completion.
- **`DineOrderService`** — refactored accept: no Transaction, snapshot cost/tax, assign session/bill, stock and batch allocations through the new table. Reject unchanged.
- **`DineStaffOrderService`** (or a method on `DineBillService`) — turn active carts into an accepted staff round.
- **`DineBillSettlementService`** — pricing (discount/voucher/points/tax), tender/gateway/pay-later handling, Transaction + details + modifiers + profits, bill/session/order status updates, approval handoff.
- **`DiscountApprovalController`** — gains bill/session side effects when the approved/denied Transaction belongs to a bill.

Shared helpers must be reused rather than duplicated: `PricingService`, `TaxService`, `TransactionTenderService`, voucher/loyalty services, `PaymentGatewayManager`, `StockMutationService`, `CashierShiftService`, `AuditLogService`.

## 9. Migrations and legacy data

- Additive migrations only; no drops or renames.
- No automatic backfill. Existing accepted orders keep their invoice and `transaction_id`; they are not shown in the bill drawer.
- Optional idempotent command `dine:backfill-bills` creates closed sessions and settled historical bills for accepted legacy orders when an operator needs joinable history.
- Rollback removes the new tables and columns.

## 10. Testing

Feature tests (RefreshDatabase, SQLite `:memory:`, `markEmailAsVerified()` where HTTP):

- Opening a second session on the same table fails; occupancy props are correct.
- QR accept creates session/bill when missing, deducts stock and batch allocations, snapshots cost/tax, and creates no Transaction.
- Accept with insufficient stock aborts entirely.
- Staff round from carts creates an accepted order, assigns items to the selected bill, and clears carts.
- Void restores product stock, warehouse stock, and batch stock; writes an `in` mutation and audit log; empty bill becomes void.
- Move rejects occupied targets; merge moves bills, renumbers sequences, closes the source.
- Split moves items only, recomputes both bills, voids an emptied source, and rejects `pending_approval` bills.
- Settlement: cash/change, transfer, gateway pending, split tender, pay later, tax inclusive/exclusive, voucher, points, manual discount, approval pending/approve/deny; exactly one Transaction; stock unchanged; bill settled; orders completed; session closed.
- Permission checks for users without `dine-bills-*`.
- Regressions: `--filter=Dine`, `CheckoutServiceTest`, `--filter=PosApi`, full suite.

Manual QA: open table → QR accept → staff round → void → split → merge → settle → table free; verify receipt, shift/outlet mismatch, and stock after void.

## 11. Risks

- Revenue for dine-in now appears at settlement, not acceptance; dashboards and reports differ from the old behaviour and must be documented.
- Batch allocation moves to a new table; void reversal must restore exactly the allocated quantities.
- The accept refactor touches stock and batch logic with high regression risk; dedicated tests are mandatory.
- Discount approval crosses two flows and must not leave a bill stuck in `pending_approval`.
- Table deletion with an open session must be blocked at the controller level.
- `dine_orders.transaction_id` becomes stale; no UI or report may rely on it.

## 12. Out of scope

Reservations, cleaning state, KDS/kitchen tickets, service charge/tips/rounding, pre-payment bill printing, table queues, delivery integration, product variants, and combo UI.

## 13. Effort

14–18 implementation tasks, roughly 10–12 working days.