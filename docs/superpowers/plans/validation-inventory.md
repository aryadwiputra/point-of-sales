# Inline Validation Inventory — Phase 2

Generated from `rg -c '\$request->validate\(' app/Http/Controllers`.
Total: **143** occurrences across 63 controllers.

Status legend: `[ ]` pending, `[~]` in progress, `[x]` migrated.

## Batch 1 — Auth, Admin & Settings

| Controller | Count |
|---|---|
| `Apps/SettingController.php` | 6 |
| `Api/V1/SettingController.php` | 6 |
| `Api/AuthController.php` | 3 |
| `RegionController.php` | 3 |
| `SetupController.php` | 1 |
| `ProfileController.php` | 1 |
| `OutletContextController.php` | 1 |
| `NotificationController.php` | 1 |
| `LanguageController.php` | 1 |
| `Auth/RegisteredUserController.php` | 1 |
| `Auth/PasswordResetLinkController.php` | 1 |
| `Auth/PasswordController.php` | 1 |
| `Auth/NewPasswordController.php` | 1 |
| `Api/V1/UserController.php` | 2 |
| `Api/V1/RoleController.php` | 2 |

## Batch 2 — Catalog, Pricing & Master Data

| Controller | Count |
|---|---|
| `Apps/PricingRuleController.php` | 7 |
| `Apps/CustomerController.php` | 5 |
| `Apps/ProductController.php` | 2 |
| `Apps/CategoryController.php` | 2 |
| `Apps/UnitController.php` | 2 |
| `Apps/WarehouseController.php` | 2 |
| `Apps/SupplierController.php` | 2 |
| `Apps/ModifierController.php` | 2 |
| `Apps/PriceListController.php` | 3 |
| `Api/V1/PriceListController.php` | 3 |
| `Api/ProductController.php` | 2 |
| `Api/CategoryController.php` | 2 |
| `Api/WarehouseController.php` | 2 |
| `Api/SupplierController.php` | 2 |
| `Api/CustomerController.php` | 2 |
| `Api/V1/UnitController.php` | 2 |

## Batch 3 — POS, Transactions & Kitchen

| Controller | Count |
|---|---|
| `Apps/TransactionController.php` | 4 |
| `Api/V1/Pos/CartController.php` | 3 |
| `Api/V1/Pos/ShiftController.php` | 2 |
| `Apps/KitchenController.php` | 2 |
| `Api/V1/Pos/CatalogController.php` | 1 |
| `Api/V1/Pos/SyncController.php` | 1 |
| `Api/V1/Pos/Concerns/HandlesPosCheckout.php` | 1 |
| `Api/V1/TransactionController.php` | 1 |
| `DineOrderController.php` | 1 |

## Batch 4 — Purchasing & Inventory Ops

| Controller | Count |
|---|---|
| `Apps/PurchaseOrderController.php` | 1 |
| `Apps/GoodsReceivingController.php` | 1 |
| `Apps/SupplierReturnController.php` | 1 |
| `Apps/StockTransferController.php` | 1 |
| `Api/V1/PurchaseOrderController.php` | 1 |
| `Api/V1/GoodsReceivingController.php` | 1 |
| `Api/V1/SupplierReturnController.php` | 1 |
| `Api/V1/StockTransferController.php` | 1 |
| `Apps/ImportExportController.php` | 2 |

## Batch 5 — Finance

| Controller | Count |
|---|---|
| `Apps/ReceivableController.php` | 3 |
| `Apps/PayableController.php` | 3 |
| `Apps/BankAccountController.php` | 3 |
| `Apps/PriceListController.php` | (see Batch 2) |
| `Api/V1/ReceivableController.php` | 3 |
| `Api/V1/PayableController.php` | 3 |
| `Api/V1/BankAccountController.php` | 3 |
| `Apps/PaymentSettingController.php` | 1 |
| `Api/V1/PaymentSettingController.php` | 1 |
| `Apps/CashierShiftController.php` | 1 |
| `Api/V1/CashierShiftController.php` | 1 |

## Batch 6 — CRM & Dine-in

| Controller | Count |
|---|---|
| `Apps/CustomerVoucherController.php` | 2 |
| `Apps/CustomerSegmentController.php` | 2 |
| `Apps/DineSessionController.php` | 3 |
| `Apps/DineBillController.php` | 3 |
| `Apps/DineTableController.php` | 2 |
| `Apps/DineAreaController.php` | 2 |
| `Apps/MemberController.php` | 1 |
| `Apps/CrmCampaignController.php` | 1 |
| `Apps/KitchenStationController.php` | 1 |
| `Api/V1/CustomerSegmentController.php` | 1 |
| `Api/V1/DineTableController.php` | 2 |
| `Api/V1/DineAreaController.php` | 2 |

## Rules for every migration

1. Preserve the exact rules, messages, nullable/required behavior, and conditional branches.
2. FormRequest `authorize()` returns `true` for now; Phase 3 moves this to Policies.
3. If a method validates in stages, keep the same stage boundaries (`sometimes`/conditional rules or multiple FormRequests) so failure order does not change.
4. Controllers must not read `$request->validate` again for the same data; use `$request->validated()`.
5. Add at least one 422 test per migrated endpoint family.
6. API V1 controllers may inherit the Apps FormRequest until Phase 6; do not duplicate rules.