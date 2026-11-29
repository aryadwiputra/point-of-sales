# ADR 0004: Frontend UI Structure

## Status

Accepted.

## Context

The frontend mixed visual primitives, dashboard chrome, page orchestration, and domain widgets in the same folders. Form fields were duplicated, modals were fragmented, and several components depended on Inertia, axios, SweetAlert, or page-level state.

## Decision

- `resources/js/Components/UI` contains presentational primitives only.
- `resources/js/Components/App` contains dashboard chrome.
- Domain folders (`POS`, `DineIn`, `Kitchen`, `Receipt`, `Barcode`, `Brand`) contain domain composition.
- `resources/js/Layouts` contains page shells only.
- `resources/js/Pages` contains route screens and page-local composition.
- UI components never import Inertia, axios, services, or pages.
- Forms use `Field` plus `Input`, `Textarea`, `Select`, or `Checkbox`.
- Standard modals use `UI/Modal`; destructive confirmations use `UI/ConfirmDialog`.
- Currency, date, and number formatting live in `Utils/format.js`.
- Colors use slate, primary, success, warning, and danger only.

## Consequences

New pages compose existing primitives. Reviewers can reject a page that invents its own field, modal, or formatter. The legacy `Dashboard` primitives are removed after migration.