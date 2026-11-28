# F&B Phase C — Kitchen Operations (Stations, Tickets, KDS)

**Status:** Design approved in brainstorming on 2026-11-25. Implementation plan not yet written.

**Goal:** Give the kitchen its own operational view: route sold items to kitchen stations, create one ticket per round per station, and let kitchen staff move items through `queued → cooking → ready` on a polling KDS — without touching prices, stock, payments, or the cashier's bill flow.

**Builds on:** `docs/superpowers/specs/2026-11-25-fnb-menu-modifiers-design.md` (Phase A) and `docs/superpowers/specs/2026-11-25-fnb-table-bills-design.md` (Phase B).

## 1. Decisions

| Topic | Decision |
|---|---|
| Channel | KDS only. No thermal kitchen-ticket printing in this phase; the model stays ready for it. |
| Routing | Product override first, then category mapping. No default fallback. Unmapped items are skipped and audited. |
| Item states | `queued`, `cooking`, `ready`, `cancelled`. No `served`. |
| Ticket status | Derived from its items: `open`, `ready`, `cancelled`, then `closed` when the kitchen clears it. |
| Kitchen role | New `kitchen` role with KDS-only permissions; no POS, transaction, or price access. |
| Stations | Per outlet. A kitchen user can be assigned to many stations. |
| Ticket granularity | One ticket per source round per station. |
| Triggers | Dine-in accept (QR), staff round from POS, and POS checkout for `takeaway`/`delivery` only. Plain `in_store` checkout is excluded. |
| Realtime | Polling every 5 seconds. No websockets, queue, or broadcasting. |
| Lifecycle independence | Payment and settlement never close a kitchen ticket; only the kitchen does. |
| Architecture | Dedicated ticket tables plus a central `KitchenTicketService`. No events/listeners, no kitchen status columns on transaction tables. |

**Data direction:** Source item → routed station → ticket item snapshot. The KDS never reads money fields.

## 2. Data model

All migrations are additive and run after the Phase B migrations.

### 2.1 `kitchen_stations` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `outlet_id` | foreignId, nullable, restrictOnDelete | Null supports legacy single-outlet data with areas that have no outlet. |
| `name` | string(100) | |
| `sort_order` | unsignedSmallInteger, default 0 | |
| `is_active` | boolean, default true | |
| timestamps | | |

Indexes: `(outlet_id, is_active, sort_order)`.
Unique intent: `(outlet_id, name)`; enforced in the controller because MySQL and SQLite treat nulls differently.

### 2.2 `kitchen_station_categories` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `kitchen_station_id` | foreignId, cascadeOnDelete | |
| `category_id` | foreignId, cascadeOnDelete | |
| `outlet_id` | foreignId, nullable, restrictOnDelete | Denormalized from the station so the unique index can enforce one mapping per outlet. |
| timestamps | | |

Unique: `(outlet_id, category_id)`. A category maps to at most one station per outlet. The database enforces this for non-null outlets; the controller enforces it for the legacy `outlet_id = null` case because MySQL and SQLite allow multiple nulls.
Index: `(kitchen_station_id)`.

### 2.3 `product_kitchen_station_overrides` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `product_id` | foreignId, cascadeOnDelete | |
| `kitchen_station_id` | foreignId, cascadeOnDelete | |
| `outlet_id` | foreignId, nullable, restrictOnDelete | Denormalized from the station. |
| timestamps | | |

Unique: `(outlet_id, product_id)`. A product overrides to at most one station per outlet. The database enforces this for non-null outlets; the controller enforces it for `outlet_id = null`.
Index: `(product_id)`.

### 2.4 `kitchen_station_user` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `kitchen_station_id` | foreignId, cascadeOnDelete | |
| `user_id` | foreignId, cascadeOnDelete | |
| timestamps | | |

Unique: `(kitchen_station_id, user_id)`.

### 2.5 `kitchen_tickets` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | Displayed as `#<id>`. |
| `kitchen_station_id` | foreignId, restrictOnDelete | A station with tickets cannot be deleted. |
| `outlet_id` | foreignId, nullable, restrictOnDelete | Snapshot of the routing outlet. |
| `dine_order_id` | foreignId, nullable, nullOnDelete | Set for dine-in sources. |
| `transaction_id` | foreignId, nullable, nullOnDelete | Set for POS sources. |
| `status` | string(16), default `open` | `open`, `ready`, `cancelled`, `closed`. |
| `order_type` | string(20) | `dine_in`, `takeaway`, `delivery`. |
| `placed_at` | timestamp | |
| `ready_at` | timestamp, nullable | Set when every active item is ready. |
| `closed_at` | timestamp, nullable | Set on clear or cancellation. |
| timestamps | | |

Unique: `(dine_order_id, kitchen_station_id)` and `(transaction_id, kitchen_station_id)`.
Indexes: `(outlet_id, status, placed_at)`, `(kitchen_station_id, status)`.

Exactly one of `dine_order_id` and `transaction_id` is set; enforced by the service. Every ticket item sets exactly one of `dine_order_item_id` and `transaction_detail_id`.

### 2.6 `kitchen_ticket_items` (new)

| Column | Type | Notes |
|---|---|---|
| `id` | bigIncrements | |
| `kitchen_ticket_id` | foreignId, cascadeOnDelete | |
| `dine_order_item_id` | foreignId, nullable, nullOnDelete | Source for dine-in. |
| `transaction_detail_id` | foreignId, nullable, nullOnDelete | Source for POS. |
| `product_name` | string(150) | Snapshot; KDS never joins products. |
| `qty` | integer | Sold units, not base units. |
| `modifiers_text` | string(500), nullable | Snapshot such as `Large, Less Sugar, Extra Shot`. |
| `note` | string(255), nullable | Item note. |
| `status` | string(16), default `queued` | `queued`, `cooking`, `ready`, `cancelled`. |
| `cancel_reason` | string(255), nullable | Filled when the cashier voids the source item. |
| `started_at` | timestamp, nullable | First time the item moved to cooking. |
| `ready_at` | timestamp, nullable | |
| `cancelled_at` | timestamp, nullable | |
| timestamps | | |

Unique: `(dine_order_item_id)` and `(transaction_detail_id)`. One source item belongs to one station and one ticket.
Indexes: `(kitchen_ticket_id, status)`, `(status)`.

### 2.7 Models

New models live in `app/Models/`:

- `KitchenStation`: `belongsTo(Outlet)`, `hasMany(KitchenStationCategory)`, `hasMany(KitchenTicket)`, `belongsToMany(User, 'kitchen_station_user')`.
- `KitchenStationCategory`: `belongsTo(KitchenStation)`, `belongsTo(Category)`.
- `ProductKitchenStationOverride`: `belongsTo(Product)`, `belongsTo(KitchenStation)`.
- `KitchenTicket`: `belongsTo(KitchenStation)`, `belongsTo(Outlet)`, `belongsTo(DineOrder)`, `belongsTo(Transaction)`, `hasMany(KitchenTicketItem)`. Constants: `STATUS_OPEN`, `STATUS_READY`, `STATUS_CANCELLED`, `STATUS_CLOSED`.
- `KitchenTicketItem`: `belongsTo(KitchenTicket)`, `belongsTo(DineOrderItem)`, `belongsTo(TransactionDetail)`. Constants: `STATUS_QUEUED`, `STATUS_COOKING`, `STATUS_READY`, `STATUS_CANCELLED`; helper `isActive()`.

All boolean, integer, and timestamp columns are cast explicitly. No model uses a global scope; the board queries statuses explicitly.

### 2.8 Unchanged

- No status columns are added to `dine_orders`, `dine_order_items`, `transactions`, or `transaction_details`.
- No price or cost column is stored on tickets or ticket items.
- No new setting seeder is required; `kitchen_enabled` falls back to `true` and the admin toggle writes the setting.

## 3. Routing

`KitchenTicketService::routeFor(Product $product, ?int $outletId): ?KitchenStation` resolves in this order:

1. `product_kitchen_station_overrides` where `product_id = product.id`, `outlet_id` matches, and the station is active.
2. `kitchen_station_categories` where `category_id = product.category_id`, `outlet_id` matches, and the station is active.
3. Otherwise `null`.

Rules:

- `outlet_id` matches exactly, including `null` for legacy data. Null never falls back to a non-null outlet.
- If malformed data yields more than one candidate, the service chooses the lowest `sort_order`, then the lowest station id. Admin validation prevents this state.
- An unmapped or inactive-station item is skipped, not an error. One audit entry `kitchen.ticket_skipped` is written per skipped item with `product_id`, `outlet_id`, and `reason`.
- Composite products route by the composite product itself, never by their components.
- Products in categories without a mapping never reach the KDS. The admin page warns about active categories that contain active products whose products have neither a category mapping nor a product override in the selected outlet.

## 4. Ticket lifecycle

### 4.1 Creation

- `createForDineOrder(DineOrder $order, ?int $outletId = null)` runs after accept or staff-round submission, inside the existing DB transaction. It groups active, non-voided items by station.
- `createForTransaction(Transaction $transaction)` runs after checkout details are created, inside the checkout DB transaction. It only runs when `order_type` is `takeaway` or `delivery`.
- One ticket is created per station; every routed item of that round becomes a ticket item with `status = queued`.
- `modifiers_text` is the modifier names joined with `, ` in selection order; `note` is copied from the source item.
- The service checks for an existing ticket for the same source and station first. The unique indexes are the final guard.
- If no item routes to a station, no ticket is created.
- `kitchen_enabled = false` makes creation a no-op.
- Ticket creation follows checkout, not payment confirmation. A `takeaway`/`delivery` sale with a gateway status of `pending` still reaches the kitchen; payment state is not part of the KDS.

### 4.2 Status transitions

Item transitions allowed:

- `queued → cooking`
- `cooking → ready`
- `cooking → queued` (undo)
- `ready → cooking` (undo)

`cancelled` is final. `ready → queued` is not allowed.

Timestamps:

- First move to `cooking` sets `started_at`.
- Move to `ready` sets `ready_at`.
- Undo from `ready` clears it; undo from `cooking` clears `started_at`.
- Cancellation sets `cancelled_at` and `cancel_reason`.

Ticket status is recomputed after every item change:

- Any item still `queued` or `cooking` → `open`.
- All non-cancelled items `ready` → `ready`; `ready_at` is set once.
- All items `cancelled` → `cancelled`; `closed_at` is set.
- When an undo moves a ticket back from `ready` to `open`, `ready_at` is cleared.
- A `closed` or `cancelled` ticket accepts no further kitchen status changes. Cashier cancellation from `DineBillService::voidItem()` is the only exception: it may cancel an item even after the ticket was cleared.

### 4.3 Kitchen actions

- Per-item status action.
- `markTicketCooking`: every `queued` item becomes `cooking`.
- `markTicketReady`: every `queued` or `cooking` item becomes `ready`.
- `clearTicket`: allowed only when ticket status is `ready`; sets `closed` and `closed_at`.
- A closed or cancelled ticket is not returned by the board.

### 4.4 Void and bill operations

- `DineBillService::voidItem()` calls `cancelForDineOrderItem($item, $reason, $userId)` inside its transaction after the item is marked void. The matching ticket item becomes `cancelled`, and the ticket is recomputed. If every item is cancelled, the ticket becomes `cancelled` even when it had already been cleared.
- Splitting a bill does not touch tickets: ticket items still reference the same `dine_order_item`.
- Moving or merging tables does not touch tickets. The KDS reads the live table name from `order.session.table`.
- Settling a bill completes the financial order but does not close, ready, or cancel its tickets.
- POS refunds/sales returns are out of scope; their tickets are unaffected.

## 5. Services

### 5.1 `app/Services/KitchenTicketService.php`

Constructor dependencies: `AuditLogService`, `OutletAccessService`.

```php
public function createForDineOrder(DineOrder $order, ?int $outletId = null): void
public function createForTransaction(Transaction $transaction): void
public function routeFor(Product $product, ?int $outletId): ?KitchenStation
public function updateItemStatus(KitchenTicketItem $item, string $status, User $user): KitchenTicketItem
public function markTicketCooking(KitchenTicket $ticket, User $user): KitchenTicket
public function markTicketReady(KitchenTicket $ticket, User $user): KitchenTicket
public function clearTicket(KitchenTicket $ticket, User $user): KitchenTicket
public function cancelForDineOrderItem(DineOrderItem $item, string $reason, int $userId): void
public function boardFor(User $user, ?int $stationId = null): Collection
public function userCanAccessStation(User $user, KitchenStation $station): bool
```

Behaviour:

- All mutations lock the ticket/item rows with `lockForUpdate()` and run inside `DB::transaction`.
- Access: a user with `kitchen-manage` reaches every station in their accessible outlets; a kitchen user reaches only stations in `kitchen_station_user`. Super-admin reaches all. A station with `outlet_id = null` is accessible by assignment or `kitchen-manage`; outlet scoping only applies when `outlet_id` is set.
- Snapshots are truncated to their column limits: `product_name` 150, `modifiers_text` 500, `note` 255.
- `boardFor` returns tickets with status `open` or `ready`, eager-loads `items`, station, `dineOrder.session.table`, and only selects fields needed by the KDS. It accepts an optional station filter and validates access. The response shape is:

```json
{
  "enabled": true,
  "server_time": "2026-11-25T12:00:00+07:00",
  "tickets": [
    {
      "id": 12,
      "status": "open",
      "order_type": "dine_in",
      "table_label": "Meja 4",
      "station": { "id": 2, "name": "Hot Kitchen" },
      "placed_at": "2026-11-25T11:58:00+07:00",
      "ready_at": null,
      "items": [
        {
          "id": 30,
          "product_name": "Nasi Goreng",
          "qty": 2,
          "modifiers_text": "Pedas, Extra Telur",
          "note": "Tanpa bawang",
          "status": "queued",
          "started_at": null,
          "ready_at": null
        }
      ]
    }
  ]
}
```

`table_label` is the live `order.session.table.name` for dine-in and `null` for POS. No price, cost, payment, or customer fields are included.
- `createForTransaction` derives the outlet from `$transaction->warehouse?->outlet_id`.
- `createForDineOrder` prefers the session table area outlet, then the passed shift outlet, then `null`.
- `KitchenTicketService` writes `kitchen.ticket_skipped`, `kitchen.ticket_item_cancelled`, and `kitchen.ticket_cleared`. `KitchenStationController` writes `kitchen.station.created`, `kitchen.station.updated`, `kitchen.station.deleted`, and `kitchen.setting_updated`. Individual status taps are not audited.

### 5.2 Integration points

- `DineOrderService::accept()` injects `KitchenTicketService`, passes the shift warehouse outlet, and calls `createForDineOrder()` after stock consumption and bill totals.
- `DineStaffOrderService::submit()` does the same after carts are consumed and the bill is recomputed.
- `CheckoutService::execute()` injects `KitchenTicketService` and calls `createForTransaction()` after `processCartItems()` and before the method returns. This covers web POS, API POS, and offline sync because offline sync rebuilds carts and calls the same checkout path.
- `DineBillService::voidItem()` injects `KitchenTicketService` and cancels the matching ticket item inside the void transaction.
- `DineSessionService::move()` and `merge()` are unchanged.

### 5.3 Failure handling

- Ticket creation runs in the same DB transaction as accept/checkout. A database error rolls the whole operation back.
- Missing mapping, inactive station, or disabled kitchen never fails a sale.
- A station with tickets cannot be deleted; the controller returns a validation error telling the admin to deactivate it.
- An inactive station stops new routing only. Existing `open`/`ready` tickets stay on the board for its assigned users and managers until cleared.
- A ticket that is already closed or cancelled rejects further kitchen status changes with a validation error; cashier cancellation remains the exception described in §4.4.

## 6. Routes, controllers, permissions

### 6.1 Permissions

| Permission | Grants |
|---|---|
| `kitchen-access` | View the KDS page and board JSON. |
| `kitchen-process` | Change item status, bulk cooking/ready, clear a ready ticket. |
| `kitchen-manage` | CRUD stations, category mapping, product overrides, user assignment, `kitchen_enabled`. |

Seeder changes:

- `PermissionSeeder` adds the three permissions before the permission-cache reset.
- `RoleSeeder` creates a role named `kitchen` with only `kitchen-access` and `kitchen-process`. It does not receive `dashboard-access`, so the kitchen role cannot open store/printer settings or the financial dashboard.
- Manager receives all three through its existing “all except excluded” rule; super-admin receives all; cashier receives none.
- `AuthenticatedSessionController` adds `kitchen-access => kitchen.index` before the `dashboard-access` fallback in its login redirect priority, so a kitchen-only user lands on the KDS instead of the gated dashboard. Hitting `/dashboard` directly still returns 403 for that role.

### 6.2 Routes (dashboard group)

| Method | URI | Name | Permission |
|---|---|---|---|
| GET | `/kitchen` | `kitchen.index` | `kitchen-access` |
| GET | `/kitchen/board` | `kitchen.board` | `kitchen-access` |
| PATCH | `/kitchen/items/{kitchenTicketItem}/status` | `kitchen.items.status` | `kitchen-process` |
| POST | `/kitchen/tickets/{kitchenTicket}/cooking` | `kitchen.tickets.cooking` | `kitchen-process` |
| POST | `/kitchen/tickets/{kitchenTicket}/ready` | `kitchen.tickets.ready` | `kitchen-process` |
| POST | `/kitchen/tickets/{kitchenTicket}/clear` | `kitchen.tickets.clear` | `kitchen-process` |
| GET | `/kitchen/stations` | `kitchen.stations.index` | `kitchen-manage` |
| POST | `/kitchen/stations` | `kitchen.stations.store` | `kitchen-manage` |
| PATCH | `/kitchen/stations/{kitchenStation}` | `kitchen.stations.update` | `kitchen-manage` |
| DELETE | `/kitchen/stations/{kitchenStation}` | `kitchen.stations.destroy` | `kitchen-manage` |
| POST | `/kitchen/settings` | `kitchen.settings` | `kitchen-manage` |

No public or mobile API routes are added.

### 6.3 Controllers

`Apps/KitchenController`:

- `index(Request)`: renders `Dashboard/Kitchen/Index` with `stations`, `selectedStationId`, `enabled`, and whether the user can manage stations.
- `board(Request)`: JSON board for polling. Never includes prices, costs, or customer data.
- `updateItemStatus`, `ticketCooking`, `ticketReady`, `clearTicket`: delegate to the service and always return JSON `{ ticket }`; validation failures return JSON 422 with `message` and `errors` so the KDS can stay on the board. The client refreshes the board after success.
- `updateSettings(Request)`: validates `enabled` boolean and writes `Setting::set('kitchen_enabled', ...)`.

`Apps/KitchenStationController`:

- `index(Request)`: outlet filter, stations with categories/users/product overrides, users holding `kitchen-access`, active products for overrides, active categories, unmapped-category warning list, and `kitchenEnabled`.
- `store(Request)`: validates `outlet_id` nullable exists, `name` required max 100, `sort_order` integer min 0, `is_active` boolean, `category_ids` array of category ids, `user_ids` array of user ids with kitchen access, `product_ids` array of product ids; rejects a category or product already mapped to another station in the same outlet.
- `update(Request, KitchenStation)`: same validation and uniqueness checks, excluding the current station.
- `destroy(KitchenStation)`: refuses when tickets exist; otherwise deletes.
- Sync rules: each sync writes `outlet_id` from the station into the pivot/override rows, uses `sync`, and rejects a category or product already mapped to another station in the same outlet.

## 7. UI

### 7.1 KDS — `resources/js/Pages/Dashboard/Kitchen/Index.jsx`

- Uses `DashboardLayout`; sidebar shows “Dapur” with `kitchen-access` and “Station Dapur” with `kitchen-manage`.
- Station tabs/filter built from accessible stations, including inactive stations that still have open/ready tickets. A kitchen user with no assignment sees an explanatory empty state.
- Three columns: **Antre**, **Dimasak**, **Siap**. A ticket is placed by its earliest item state: any `queued` → Antre, else any `cooking` → Dimasak, else Siap.
- Ticket card:
  - `#<id>`, table name for dine-in or order-type label for POS, elapsed time since `placed_at`.
  - Items with `qty`, `product_name`, modifier text, and note.
  - Per-item action button: “Mulai” (`queued → cooking`), “Siap” (`cooking → ready`), and an undo action when in `cooking`/`ready`.
  - Ticket actions: “Mulai semua”, “Siap semua”, and “Bersihkan” on ready tickets.
- Poll `/kitchen/board` every 5 seconds with `fetch`; keep the current station filter; pause when `document.hidden` and refresh on visibility.
- Show “Terakhir diperbarui …”, a manual refresh button, and a non-audio new-ticket indicator.
- Tablet-first with large touch targets; responsive on phones without horizontal scrolling of the board.
- No prices, costs, customer identity, or payment state.

### 7.2 Station admin — `resources/js/Pages/Dashboard/Kitchen/Stations/Index.jsx`

- Outlet filter and station list with active/inactive state.
- Modal form for name, sort order, active flag, category mapping, kitchen-user assignment, and product overrides.
- Warning panel for active categories whose active products have no category mapping and no product override in the selected outlet.
- `kitchen_enabled` toggle with confirmation.
- Delete is disabled/rejected when tickets exist; deactivation is the fallback.

### 7.3 Components

- `resources/js/Components/Kitchen/TicketCard.jsx`
- `resources/js/Components/Kitchen/StationTabs.jsx`
- Use existing `Dashboard/Modal`, `Input`, `Button`, `useAuthorization`, `toast`, and `router` patterns.

## 8. Settings

- Key: `kitchen_enabled` (global boolean, fallback `true`).
- Read with `Setting::getBool('kitchen_enabled', true)` in ticket creation and board rendering.
- When disabled: no new tickets, the KDS page shows a disabled notice, and existing tickets are still readable.
- No seeder is added; the fallback keeps fresh and upgraded installs working.

## 9. Migrations

| File | Table |
|---|---|
| `2026_11_25_200001_create_kitchen_stations_table.php` | `kitchen_stations` |
| `2026_11_25_200002_create_kitchen_station_categories_table.php` | `kitchen_station_categories` |
| `2026_11_25_200003_create_product_kitchen_station_overrides_table.php` | `product_kitchen_station_overrides` |
| `2026_11_25_200004_create_kitchen_station_user_table.php` | `kitchen_station_user` |
| `2026_11_25_200005_create_kitchen_tickets_table.php` | `kitchen_tickets` |
| `2026_11_25_200006_create_kitchen_ticket_items_table.php` | `kitchen_ticket_items` |

Rules:

- Additive only; no backfill of historical orders or transactions.
- Foreign keys follow the table definitions above.
- Rollback drops only the six new tables.
- MySQL and SQLite must both pass the schema tests.

## 10. Testing

All tests use `RefreshDatabase`, seed `PermissionSeeder → RoleSeeder → UserSeeder`, and run on SQLite `:memory:`. Fixtures must include `products.category_id`; customer fixtures need `customers.address`; test products use `tax_rate = 0`.

| Test | Coverage |
|---|---|
| `KitchenSchemaTest` | Six tables, columns, unique indexes, model relations and casts. |
| `KitchenRoutingTest` | Override wins, category fallback, outlet isolation, null outlet, inactive station, unmapped skip + audit, malformed multi-candidate ordering. |
| `KitchenDineOrderTicketTest` | QR accept creates one ticket per station with snapshots; submitted/rejected orders create none; idempotent re-run; composite routes by composite product. |
| `KitchenStaffRoundTest` | Staff round creates tickets after bill submission and includes cart note/modifiers. |
| `KitchenPosTicketTest` | Checkout `takeaway` and `delivery` create tickets; `in_store` creates none; API/offline sync path is covered; disabled kitchen creates none. |
| `KitchenStatusTest` | Item forward/undo transitions, ticket derivation, bulk actions, clear-only-when-ready, closed/cancelled immutability, kitchen user station isolation, manager access. |
| `KitchenVoidTest` | Voiding a bill item cancels its ticket item; voiding all items cancels the ticket; ticket item snapshot remains. |
| `KitchenBoardTest` | JSON shape, active-only filtering, station filter, assignment filtering, no prices/costs/customer data, 403 for unauthorized. |
| `KitchenStationAdminTest` | Station CRUD, category/product uniqueness per outlet, user assignment, delete blocked by tickets, unmapped-category warning data, setting toggle. |
| `KitchenPermissionTest` | Kitchen role has access/process only and no `dashboard-access`; login redirects to the KDS; cashier denied; manager/super-admin allowed; role seeding. |

Verification commands:

```bash
rtk php artisan test --filter=Kitchen
rtk php artisan test
rtk pint
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

Manual QA:

- Configure two stations and map categories and one product override.
- Accept a QR order and confirm one ticket per station and correct snapshots.
- Send a staff round and a POS takeaway order; confirm tickets appear after checkout.
- Move a table and confirm the KDS shows the new table name.
- Void an item and confirm it disappears as cancelled.
- Run the board on a tablet, verify 5-second updates and bulk actions.
- Disable `kitchen_enabled` and confirm no new tickets are created.
- Queue an offline POS takeaway sale, reconnect, and confirm the ticket appears after sync.

## 11. Risks

- **Mapping gaps:** items silently skip the kitchen. Mitigated by the admin warning, audit entries, and routing tests.
- **Ready pile-up:** ready tickets stay until cleared. The admin can clear them; no auto-purge in this phase.
- **Offline delay:** offline transactions only produce tickets after a successful sync.
- **Polling load:** 5-second polling per kitchen user; the board only returns active tickets with indexed queries and eager loading.
- **Refunds:** POS refunds/sales returns do not cancel tickets; out of scope.
- **Permission cache:** running the seeders leaves stale session permissions; log out and back in.
- **Legacy null outlet:** stations and mappings with `outlet_id = null` only match routing with a null outlet; admins on multi-outlet installs must map per outlet.

## 12. Out of scope

- Thermal kitchen-ticket printing and printer routing (model is ready).
- Sound alerts, websockets, broadcasting, queues, and push notifications.
- Prep-time estimates, station load balancing, and auto-assignment.
- `served` or delivery-handoff item states.
- Mobile/public kitchen API.
- Ingredient depletion, recipes, yield, and waste (Phase D).
- Service charge, tips, rounding, queue numbers (Phase E).
- Kitchen analytics (Phase F).

## 13. Effort

12–15 implementation tasks, approximately 8–10 working days.

## 14. Documentation

- Add `docs/features/kitchen.md`.
- Update `docs/feature-index.md`, `docs/architecture-overview.md`, and `docs/testing-manual.md`.