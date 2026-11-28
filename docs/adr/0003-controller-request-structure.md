# ADR 0003 — Controller and FormRequest Directory Structure

## Status

Accepted.

## Context

Controllers were grouped by a mix of entry point and history. `Apps/`, `Auth/`,
and `Reports/` were clear, but 16 controllers lived at the root while 7 legacy
controllers in `Api/` served `/api/v1` routes next to `Api/V1/`. FormRequests had
domain folders, yet 14 older requests still lived at the `Requests` root.

The structure still worked, but a developer could not tell from a path which
entry point a class served or whether a root file was current.

## Decision

Group HTTP entry points by surface first, then by responsibility.

```
app/Http/Controllers/
  Controller.php
  Apps/
    Admin/          user, role, permission, region
    Documents/      invoice, receipt, and shipping documents
    System/         dashboard, profile, notifications, outlet context, language, tour
    {Domain}/       dashboard business modules
  Api/
    V1/             JSON API v1 controllers
    V1/Pos/         POS API controllers
    V1/Webhooks/    payment gateway webhooks
  Auth/             web authentication
  Public/           public portal, dine menu, dine ordering
  Reports/          report controllers
  Setup/            first-install setup
```

Rules:

- `Controller.php` is the only file at the `Controllers` root.
- API controllers never extend dashboard controllers.
- Public routes use `Public/`; setup routes use `Setup/`.
- Dashboard utilities and admin screens live under `Apps/System/` and
  `Apps/Admin/` rather than at the root.

FormRequests follow the same domain names as their controllers:

```
app/Http/Requests/{Domain}/
```

- A request shared by web and API stays in the domain folder.
- API-specific rules live in `Requests/{Domain}/Api/` only when they differ
  materially.
- Requests with different rules stay separate even when their names overlap;
  they are moved, not merged.

## Consequences

- A path now states the entry point and the owning domain.
- Routes, middleware, validation, and response behavior are unchanged by the
  move; only namespaces and imports change.
- New controllers and requests have one obvious location.
- `tests/Feature/Architecture/ControllerStructureTest.php` guards the root
  layout.