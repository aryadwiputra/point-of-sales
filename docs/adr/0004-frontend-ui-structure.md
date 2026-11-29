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
- Forms use `Field` plus `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `DateInput`, or `DateTimeInput`. Date and datetime controls never use native `<input type="date">` outside `DateInput`/`DateTimeInput`.
- Repeated form rows use `Fieldset` and `Repeater`; searchable selects use `Combobox`; binary settings use `Switch`.
- Standard modals use `UI/Modal`; destructive confirmations use `UI/ConfirmDialog`.
- Side panels use `UI/Drawer`; text-input confirmations use `UI/PromptDialog`.
- Tables use `UI/Table`; page headers, cards, empty states, and stat tiles use `PageHeader`, `Card`, `EmptyState`, and `StatCard`.
- Page headings are text-only. Icons belong in actions, cards, stats, and empty states, never inside an `<h1>`.
- Currency, date, and number formatting live in `Utils/format.js`.
- Colors use slate, primary, success, warning, and danger only.

## Consequences

New pages compose existing primitives. Reviewers can reject a page that invents its own field, modal, or formatter. The legacy `Dashboard` primitives are removed after migration.