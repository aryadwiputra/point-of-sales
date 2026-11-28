# ADR 0001 — Service + Action Layering

## Status

Accepted.

## Context

Business logic was split unevenly: some modules had services, others ran stock
updates, settlements, and audit writes directly inside controllers. Validation
was inline in 63 controllers. Object-level authorization lived in private
controller helpers, and status values were magic strings spread across models,
services, and queries.

The result was hard to test in isolation and easy to break when a second entry
point (API) needed the same operation.

## Decision

Use one layering convention for every dashboard and API module.

```
HTTP Controller
  → FormRequest          validation + object authorization (404/403)
  → Action               one write use case; owns DB::transaction and locks
  → Service              domain logic shared by more than one Action
  → Query                read model: filters, pagination, presentation arrays
  → Model / Enum / Policy
```

Directory map:

| Path | Responsibility |
|------|----------------|
| `app/Http/Controllers/Apps/` | Inertia/dashboard HTTP entry points |
| `app/Http/Controllers/Api/V1/` | JSON HTTP entry points; never extends an Apps controller |
| `app/Http/Requests/{Domain}/` | FormRequest validation; `authorize()` for object-scoped writes |
| `app/Actions/{Domain}/` | One write use case per class, `execute(...)` |
| `app/Services/` | Reusable domain logic; no HTTP, no Inertia |
| `app/Queries/{Domain}/` | Read queries and presentation transforms; no writes |
| `app/Data/{Domain}/` | Readonly DTOs passed into Actions |
| `app/Enums/` | Backed enums for persisted status/type values |
| `app/Policies/` | Object-level authorization |

Rules:

- Controllers do not call `DB::` and do not call `$request->validate()`.
- An Action owns the transaction boundary for its write and locks affected
  inventory rows with `lockForUpdate()` before mutating stock.
- Services are injected into Actions or Queries; they never render responses.
- Queries return paginators, collections, or plain arrays; they do not write.
- `product_warehouse.stock` is operational stock and `products.stock` is the
  aggregate; both change in the same transaction.
- Audit logging stays synchronous. It must not be deferred to a queue.
- Outbound WhatsApp/CRM sends run as queued jobs.

Example: sales return.

```
Apps\SalesReturnController / Api\V1\SalesReturnController
  → StoreSalesReturnRequest / UpdateSalesReturnRequest
  → CreateSalesReturnAction / UpdateSalesReturnAction / CompleteSalesReturnAction
  → SalesReturnService (settlement, code, remaining qty)
  → SalesReturnQuery (list, accessible objects, transforms)
```

## Consequences

- Both HTTP entry points share the same write path and DTOs.
- Tests can target an Action or Service without booting Inertia.
- Controllers stay thin and reviewable.
- More files per module; a change touching both read and write paths may touch
  a Query and an Action.
- New modules must follow the same layout instead of adding logic to a
  controller.