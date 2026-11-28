# ADR 0002 — API V1 Decoupling from Dashboard Controllers

## Status

Accepted.

## Context

Most `app/Http/Controllers/Api/V1/*` controllers extended their dashboard
counterparts in `app/Http/Controllers/Apps/*`. The API inherited protected
helpers, constructor dependencies, and sometimes Inertia-oriented methods. That
made the API impossible to evolve independently and coupled JSON responses to
dashboard changes.

## Decision

Every API V1 controller extends `App\Http\Controllers\Controller` directly.

Shared behavior is extracted into the layer that owns it:

- read logic, filters, pagination, transforms → `app/Queries/{Domain}/`
- write use cases → `app/Actions/{Domain}/`
- reusable domain rules → `app/Services/`
- validation and object authorization → `app/Http/Requests/{Domain}/`
- JSON envelope → `ApiResponder` trait

API and dashboard controllers may share Queries, Actions, Services, DTOs, and
FormRequests; they may not share controller inheritance.

Preserved contracts:

- route URIs, methods, names, middleware, and Sanctum abilities
- response envelopes and pagination shape
- `404` before `403`/`422` ordering for object-scoped routes
- web redirects and session errors versus API `422` JSON

Example: transaction reads.

```
Apps\TransactionController ─┐
                            ├→ TransactionIndexQuery
Api\V1\TransactionController┘
```

## Consequences

- API behavior can change without touching dashboard controllers.
- Duplicate helper methods disappear; a fix in a Query applies to both entry
  points.
- Controllers become thin adapters over shared read/write objects.
- New API endpoints must compose Queries/Actions instead of inheriting a
  dashboard controller.