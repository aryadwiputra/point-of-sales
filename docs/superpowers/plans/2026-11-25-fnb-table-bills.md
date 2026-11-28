# F&B Phase B — Table Sessions & Bills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn dine-in into a real F&B table lifecycle: sessions own tables, accepted rounds accumulate into bills, and each bill settles into exactly one Transaction while stock leaves inventory at accept time.
**Architecture:** New `dine_sessions`, `dine_bills`, and `dine_order_item_batch_allocations` tables sit between tables and orders. `DineOrderService` stops creating Transactions and instead snapshots cost/tax onto items and assigns them to a bill; settlement is a separate service that reuses the POS pricing, tax, tender, loyalty, gateway, receivable, and stock-mutation helpers. All mutations run inside `DB::transaction` with row locks.
**Tech Stack:** Laravel 13/PHP 8.3, Inertia 3 + React 19, PHPUnit 12 (SQLite :memory:), Tailwind 3
**Spec:** docs/superpowers/specs/2026-11-25-fnb-table-bills-design.md

## Global Constraints

- Treat `product_warehouse.stock` as the operational stock and keep `products.stock` aggregate in sync inside the same transaction. Lock `product_warehouse` and `product_batches` rows with `lockForUpdate()` before decrementing or restoring.
- Every stock mutation must write `stock_mutations` through `StockMutationService::recordMutation()` with the same reference type/id used by the source document.
- Migrations are additive only: create new tables and add nullable/defaulted columns. Never drop or rename existing columns in `up()`; `down()` removes only the new tables and columns.
- Never run the demo seeder against production. Do not add demo users or demo data to `DatabaseSeeder`.
- Tests use `RefreshDatabase`, SQLite `:memory:`, seed `PermissionSeeder`, `RoleSeeder`, `UserSeeder`, call `markEmailAsVerified()` before `actingAs()`, create the `PUSAT` warehouse, create a test `Category` with `image` and `description`, and set `tax_rate = 0` on products unless tax is under test.
- UI strings are Indonesian; code, comments, test names, and this plan are English.
- Use `rtk` for project commands in this environment: `rtk php artisan test --filter=...`, `rtk vendor/bin/pint`, `rtk php artisan migrate`. If `rtk` is unavailable, run the same command without the prefix.
- Use npm and the committed `package-lock.json`. Frontend verification is `PUPPETEER_SKIP_DOWNLOAD=true npm run build`.
- Route names for this phase are exactly `dine-sessions.store|close|move|merge` and `dine-bills.submit-cart|void-item|split|settle`. Existing `dine-tables.*` and `dine-orders.*` remain unchanged.
- New permissions are exactly `dine-bills-access` and `dine-bills-process`. They are granted to `cashier`, `manager`, and `super-admin`; accept/reject stays under `dine-orders-access`/`dine-orders-process`.
- The Transaction is created only at settlement. Accept and staff rounds create no Transaction, TransactionDetail, or Profit rows.
- Revenue for dine-in appears at settlement. Reports and dashboards that read Transactions therefore see dine-in revenue later than Phase A did.

---

## File Map

### Create

| File | Responsibility |
|---|---|
| `database/migrations/2026_11_25_100001_create_dine_sessions_table.php` | Session table, indexes, self merge FK. |
| `database/migrations/2026_11_25_100002_create_dine_bills_table.php` | Bill table, unique session+sequence, unique transaction FK. |
| `database/migrations/2026_11_25_100003_create_dine_order_item_batch_allocations_table.php` | Per-item batch allocation rows for accepted rounds. |
| `database/migrations/2026_11_25_100004_add_session_columns_to_dine_orders_table.php` | `dine_orders.dine_session_id`, `source`. |
| `database/migrations/2026_11_25_100005_add_bill_and_cost_columns_to_dine_order_items_table.php` | `dine_bill_id`, `unit_cost`, `tax_type`, `tax_rate`. |
| `database/migrations/2026_11_25_100006_add_void_columns_to_dine_order_items_table.php` | `voided_at`, `voided_by`, `void_reason`. |
| `app/Models/DineSession.php` | Session model, statuses, relations, open scope. |
| `app/Models/DineBill.php` | Bill model, statuses, relations, transaction link. |
| `app/Models/DineOrderItemBatchAllocation.php` | Allocation model. |
| `app/Services/DineSessionService.php` | Open/close/move/merge, occupancy, lock and pending guards. |
| `app/Services/DineBillService.php` | Next sequence, totals, split, void, order completion. |
| `app/Services/DineStaffOrderService.php` | Turn active POS carts into an accepted staff round. |
| `app/Support/Dine/DineSettlementContext.php` | Settlement input DTO. |
| `app/Support/Dine/DineSettlementResult.php` | Settlement output DTO. |
| `app/Services/DineBillSettlementService.php` | One-Transaction settlement, discounts, tax, tenders, approval handoff. |
| `app/Http/Controllers/Apps/DineSessionController.php` | Session HTTP actions. |
| `app/Http/Controllers/Apps/DineBillController.php` | Submit-cart, void, split, settle HTTP actions. |
| `app/Console/Commands/BackfillDineBills.php` | Idempotent legacy accepted-order history backfill. |
| `resources/js/Components/DineIn/OpenTableModal.jsx` | Open-table form. |
| `resources/js/Components/DineIn/BillDrawer.jsx` | Session/bill drawer and action wiring. |
| `resources/js/Components/DineIn/SplitBillModal.jsx` | Item checklist split form. |
| `resources/js/Components/DineIn/MergeTableModal.jsx` | Target occupied-table merge form. |
| `resources/js/Components/DineIn/MoveTableModal.jsx` | Target available-table move form. |
| `resources/js/Components/DineIn/SettleBillModal.jsx` | Customer, voucher, points, discount, tender, cash, bank, pay-later settlement form. |
| `resources/js/Components/POS/TableSelector.jsx` | POS table and open-bill picker. |
| `tests/Feature/DineIn/DineSchemaTest.php` | Schema and model relation test. |
| `tests/Feature/DineIn/DineSessionServiceTest.php` | Session lifecycle tests. |
| `tests/Feature/DineIn/DineBillServiceTest.php` | Bill totals, split, void, batch restore tests. |
| `tests/Feature/DineIn/DineOrderAcceptTest.php` | Accept refactor, no Transaction, stock abort, allocations. |
| `tests/Feature/DineIn/DineStaffOrderTest.php` | Staff round from carts. |
| `tests/Feature/DineIn/DineBillSettlementTest.php` | Cash, tax, discounts, tenders, pay later, no stock movement. |
| `tests/Feature/DineIn/DineDiscountApprovalTest.php` | Approve/deny bill side effects and pending guards. |
| `tests/Feature/DineIn/DineSessionRoutesTest.php` | Session routes and permissions. |
| `tests/Feature/DineIn/DineBillRoutesTest.php` | Bill routes and permissions. |
| `tests/Feature/DineIn/BackfillDineBillsTest.php` | Backfill idempotency. |

### Modify

| File | Responsibility |
|---|---|
| `app/Models/DineOrder.php` | Session/source fillable, constants, session relation. |
| `app/Models/DineOrderItem.php` | Bill/cost/tax/void fillable, casts, relations, active scope. |
| `app/Models/DiningTable.php` | Sessions relation. |
| `app/Services/DineOrderService.php` | Accept creates session/bill, snapshots, stock, allocations; no Transaction. |
| `app/Http/Controllers/Apps/DineTableController.php` | Occupancy/session props, status filter, delete guard, settlement options. |
| `app/Http/Controllers/Api/V1/DineTableController.php` | Inherits props; delete guard through parent. |
| `app/Http/Controllers/Apps/DineOrderController.php` | Eager-load session/bill data for the orders page. |
| `app/Http/Controllers/DineOrderController.php` | Attach the open session and QR source at public submission. |
| `app/Http/Controllers/Api/V1/DineOrderController.php` | Eager-load session/bill data for JSON. |
| `app/Http/Controllers/Apps/DiscountApprovalController.php` | Approve/deny bill and session side effects. |
| `app/Http/Controllers/Apps/TransactionController.php` | POS props for dine tables/sessions. |
| `app/Http/Controllers/Apps/DineBillController.php` | Uses settlement DTO and routes result. |
| `routes/web.php` | Session and bill routes. |
| `database/seeders/PermissionSeeder.php` | New dine-bill permissions. |
| `database/seeders/RoleSeeder.php` | Cashier/manager/super-admin grants. |
| `resources/js/Pages/Dashboard/DineIn/Tables/Index.jsx` | Occupancy, filters, open modal, drawer. |
| `resources/js/Pages/Dashboard/DineIn/Orders/Index.jsx` | Accepted order session/bill link and status labels. |
| `resources/js/Pages/Dashboard/Transactions/Index.jsx` | POS table mode and send-to-table action. |
| `docs/features/dine-in.md` | Runtime lifecycle documentation. |
| `docs/feature-index.md` | Feature index entry. |
| `docs/architecture-overview.md` | Session/bill architecture notes. |
| `docs/testing-manual.md` | Manual QA lifecycle. |

---

### Task 1: Schema and Models

**Files**
- Create: `database/migrations/2026_11_25_100001_create_dine_sessions_table.php`, `..._100002_create_dine_bills_table.php`, `..._100003_create_dine_order_item_batch_allocations_table.php`, `..._100004_add_session_columns_to_dine_orders_table.php`, `..._100005_add_bill_and_cost_columns_to_dine_order_items_table.php`, `..._100006_add_void_columns_to_dine_order_items_table.php`
- Create: `app/Models/DineSession.php`, `app/Models/DineBill.php`, `app/Models/DineOrderItemBatchAllocation.php`
- Modify: `app/Models/DineOrder.php`, `app/Models/DineOrderItem.php`, `app/Models/DiningTable.php`
- Test: `tests/Feature/DineIn/DineSchemaTest.php`

**Interfaces**
- Consumes: existing `dine_tables`, `dine_orders`, `dine_order_items`, `transactions`, `product_batches`, `users` tables.
- Produces: `DineSession::STATUS_OPEN|STATUS_CLOSED`, `DineBill::STATUS_OPEN|STATUS_PENDING_APPROVAL|STATUS_SETTLED|STATUS_VOID`, `DineOrder::SOURCE_QR|SOURCE_STAFF`, relations `DiningTable::sessions()`, `DineSession::bills()`, `DineBill::items()`, `DineOrderItem::bill()`, `DineOrderItem::batchAllocations()`.

- [ ] **Step 1: Write the failing schema test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DineSession;
use App\Models\Category;
use App\Models\DiningTable;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DineSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_dine_tables_and_columns_exist(): void
    {
        $this->assertTrue(Schema::hasTable('dine_sessions'));
        $this->assertTrue(Schema::hasTable('dine_bills'));
        $this->assertTrue(Schema::hasTable('dine_order_item_batch_allocations'));
        $this->assertTrue(Schema::hasColumns('dine_sessions', [
            'dine_table_id', 'status', 'guest_count', 'opened_by', 'opened_at',
            'closed_at', 'merged_into_session_id', 'notes',
        ]));
        $this->assertTrue(Schema::hasColumns('dine_bills', [
            'dine_session_id', 'sequence', 'status', 'customer_id', 'subtotal',
            'discount_total', 'tax_total', 'grand_total', 'transaction_id',
            'settled_at', 'created_by',
        ]));
        $this->assertTrue(Schema::hasColumns('dine_orders', ['dine_session_id', 'source']));
        $this->assertTrue(Schema::hasColumns('dine_order_items', [
            'dine_bill_id', 'unit_cost', 'tax_type', 'tax_rate',
            'voided_at', 'voided_by', 'void_reason',
        ]));
        $this->assertTrue(Schema::hasColumns('dine_order_item_batch_allocations', [
            'dine_order_item_id', 'product_batch_id', 'qty',
        ]));
    }

    public function test_dine_models_expose_relations_and_defaults(): void
    {
        $table = DiningTable::create([
            'name' => 'Meja Skema',
            'is_active' => true,
            'capacity' => 4,
        ]);

        $session = DineSession::create([
            'dine_table_id' => $table->id,
            'opened_at' => now(),
        ]);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'dine_session_id' => $session->id,
            'access_token' => 'schema-token',
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
        ]);
        $item = DineOrderItem::create([
            'dine_order_id' => $order->id,
            'dine_bill_id' => $bill->id,
            'product_id' => $this->product()->id,
            'qty' => 1,
            'price' => 1000,
        ]);

        $this->assertTrue($table->sessions()->exists());
        $this->assertSame(1, $session->bills()->count());
        $this->assertSame($session->id, $order->session->id);
        $this->assertSame($bill->id, $item->bill->id);
        $this->assertSame('open', $session->status);
        $this->assertSame('qr', $order->source);
        $this->assertSame(0, $item->unit_cost);
        $this->assertFalse($item->isVoided());
    }

    private function product(): Product
    {
        $category = Category::create([
            'name' => 'Kategori Skema',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);

        return Product::create([
            'title' => 'Produk Skema',
            'sku' => 'SKU-SCHEMA-'.uniqid(),
            'buy_price' => 500,
            'sell_price' => 1000,
            'stock' => 5,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-SCHEMA-'.uniqid(),
            'description' => 'Produk test',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineSchemaTest
```

Expected: failure because the new tables, columns, and models do not exist.

- [ ] **Step 3: Create the three new-table migrations**

`database/migrations/2026_11_25_100001_create_dine_sessions_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dine_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dine_table_id')->constrained('dine_tables')->restrictOnDelete();
            $table->string('status', 16)->default('open');
            $table->unsignedSmallInteger('guest_count')->nullable();
            $table->foreignId('opened_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->foreignId('merged_into_session_id')->nullable()->constrained('dine_sessions')->nullOnDelete();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['dine_table_id', 'status']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dine_sessions');
    }
};
```

`database/migrations/2026_11_25_100002_create_dine_bills_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dine_bills', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dine_session_id')->constrained('dine_sessions')->cascadeOnDelete();
            $table->unsignedSmallInteger('sequence');
            $table->string('status', 20)->default('open');
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->bigInteger('subtotal')->default(0);
            $table->bigInteger('discount_total')->default(0);
            $table->bigInteger('tax_total')->default(0);
            $table->bigInteger('grand_total')->default(0);
            $table->foreignId('transaction_id')->nullable()->unique()->constrained('transactions')->nullOnDelete();
            $table->timestamp('settled_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['dine_session_id', 'sequence']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dine_bills');
    }
};
```

`database/migrations/2026_11_25_100003_create_dine_order_item_batch_allocations_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dine_order_item_batch_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dine_order_item_id')->constrained('dine_order_items')->cascadeOnDelete();
            $table->foreignId('product_batch_id')->constrained('product_batches')->cascadeOnDelete();
            $table->integer('qty');
            $table->timestamps();

            $table->unique(
                ['dine_order_item_id', 'product_batch_id'],
                'diba_item_batch_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dine_order_item_batch_allocations');
    }
};
```

- [ ] **Step 4: Create the three alter migrations**

`database/migrations/2026_11_25_100004_add_session_columns_to_dine_orders_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dine_orders', function (Blueprint $table) {
            $table->foreignId('dine_session_id')->nullable()->constrained('dine_sessions')->nullOnDelete();
            $table->string('source', 10)->default('qr');
            $table->index('dine_session_id');
        });
    }

    public function down(): void
    {
        Schema::table('dine_orders', function (Blueprint $table) {
            $table->dropForeign(['dine_session_id']);
            $table->dropIndex(['dine_session_id']);
            $table->dropColumn(['dine_session_id', 'source']);
        });
    }
};
```

`database/migrations/2026_11_25_100005_add_bill_and_cost_columns_to_dine_order_items_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dine_order_items', function (Blueprint $table) {
            $table->foreignId('dine_bill_id')->nullable()->constrained('dine_bills')->nullOnDelete();
            $table->bigInteger('unit_cost')->default(0);
            $table->string('tax_type', 20)->nullable();
            $table->decimal('tax_rate', 5, 2)->default(0);
            $table->index('dine_bill_id');
        });
    }

    public function down(): void
    {
        Schema::table('dine_order_items', function (Blueprint $table) {
            $table->dropForeign(['dine_bill_id']);
            $table->dropIndex(['dine_bill_id']);
            $table->dropColumn(['dine_bill_id', 'unit_cost', 'tax_type', 'tax_rate']);
        });
    }
};
```

`database/migrations/2026_11_25_100006_add_void_columns_to_dine_order_items_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('dine_order_items', function (Blueprint $table) {
            $table->timestamp('voided_at')->nullable();
            $table->foreignId('voided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('void_reason', 255)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('dine_order_items', function (Blueprint $table) {
            $table->dropForeign(['voided_by']);
            $table->dropColumn(['voided_at', 'voided_by', 'void_reason']);
        });
    }
};
```

- [ ] **Step 5: Create the new models**

`app/Models/DineSession.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DineSession extends Model
{
    use HasFactory;

    public const STATUS_OPEN = 'open';

    public const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'dine_table_id',
        'status',
        'guest_count',
        'opened_by',
        'opened_at',
        'closed_at',
        'merged_into_session_id',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'guest_count' => 'integer',
            'opened_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(DiningTable::class, 'dine_table_id');
    }

    public function bills(): HasMany
    {
        return $this->hasMany(DineBill::class);
    }

    public function openedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opened_by');
    }

    public function mergedInto(): BelongsTo
    {
        return $this->belongsTo(DineSession::class, 'merged_into_session_id');
    }

    public function mergedSessions(): HasMany
    {
        return $this->hasMany(DineSession::class, 'merged_into_session_id');
    }

    public function isOpen(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    public function scopeOpen($query)
    {
        return $query->where('status', self::STATUS_OPEN);
    }
}
```

`app/Models/DineBill.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DineBill extends Model
{
    use HasFactory;

    public const STATUS_OPEN = 'open';

    public const STATUS_PENDING_APPROVAL = 'pending_approval';

    public const STATUS_SETTLED = 'settled';

    public const STATUS_VOID = 'void';

    protected $fillable = [
        'dine_session_id',
        'sequence',
        'status',
        'customer_id',
        'subtotal',
        'discount_total',
        'tax_total',
        'grand_total',
        'transaction_id',
        'settled_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'sequence' => 'integer',
            'subtotal' => 'integer',
            'discount_total' => 'integer',
            'tax_total' => 'integer',
            'grand_total' => 'integer',
            'settled_at' => 'datetime',
        ];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(DineSession::class, 'dine_session_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(DineOrderItem::class, 'dine_bill_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function scopeOpen($query)
    {
        return $query->where('status', self::STATUS_OPEN);
    }
}
```

`app/Models/DineOrderItemBatchAllocation.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DineOrderItemBatchAllocation extends Model
{
    protected $fillable = [
        'dine_order_item_id',
        'product_batch_id',
        'qty',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
        ];
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(DineOrderItem::class, 'dine_order_item_id');
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(ProductBatch::class, 'product_batch_id');
    }
}
```

- [ ] **Step 6: Update the existing models**

`app/Models/DineOrder.php` — add constants after the status constants, add fillable entries, and add the relation:

```php
    public const SOURCE_QR = 'qr';

    public const SOURCE_STAFF = 'staff';

    protected $fillable = [
        'dine_table_id',
        'dine_session_id',
        'customer_id',
        'access_token',
        'status',
        'source',
        'notes',
        'payment_option',
        'payment_method',
        'payment_status',
        'payment_reference',
        'payment_url',
        'cashier_id',
        'transaction_id',
        'subtotal',
        'item_count',
        'submitted_at',
    ];

    public function session(): BelongsTo
    {
        return $this->belongsTo(DineSession::class, 'dine_session_id');
    }
```

`app/Models/DineOrderItem.php` — replace the fillable/casts and add relations:

```php
    protected $fillable = [
        'dine_order_id',
        'dine_bill_id',
        'product_id',
        'unit_id',
        'conversion_factor',
        'qty',
        'price',
        'unit_cost',
        'tax_type',
        'tax_rate',
        'note',
        'voided_at',
        'voided_by',
        'void_reason',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'integer',
            'price' => 'integer',
            'unit_cost' => 'integer',
            'tax_rate' => 'decimal:2',
            'conversion_factor' => 'decimal:4',
            'voided_at' => 'datetime',
        ];
    }

    public function bill(): BelongsTo
    {
        return $this->belongsTo(DineBill::class, 'dine_bill_id');
    }

    public function batchAllocations()
    {
        return $this->hasMany(DineOrderItemBatchAllocation::class);
    }

    public function voidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'voided_by');
    }

    public function isVoided(): bool
    {
        return $this->voided_at !== null;
    }

    public function scopeActive($query)
    {
        return $query->whereNull('voided_at');
    }
```

`app/Models/DiningTable.php` — add:

```php
    public function sessions(): HasMany
    {
        return $this->hasMany(DineSession::class, 'dine_table_id');
    }
```

- [ ] **Step 7: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineSchemaTest
```

- [ ] **Step 8: Commit**

```bash
git add database/migrations/2026_11_25_100001_create_dine_sessions_table.php \
  database/migrations/2026_11_25_100002_create_dine_bills_table.php \
  database/migrations/2026_11_25_100003_create_dine_order_item_batch_allocations_table.php \
  database/migrations/2026_11_25_100004_add_session_columns_to_dine_orders_table.php \
  database/migrations/2026_11_25_100005_add_bill_and_cost_columns_to_dine_order_items_table.php \
  database/migrations/2026_11_25_100006_add_void_columns_to_dine_order_items_table.php \
  app/Models/DineSession.php app/Models/DineBill.php \
  app/Models/DineOrderItemBatchAllocation.php app/Models/DineOrder.php \
  app/Models/DineOrderItem.php app/Models/DiningTable.php \
  tests/Feature/DineIn/DineSchemaTest.php
git commit -m "feat(dine-in): add table session and bill schema"
```

---

### Task 2: DineSessionService

**Files**
- Create: `app/Services/DineSessionService.php`
- Test: `tests/Feature/DineIn/DineSessionServiceTest.php`

**Interfaces**
- Consumes: `DineSession`, `DineBill`, `DiningTable`, `Outlet`, `OutletAccessService`.
- Produces:
  - `open(DiningTable $table, ?int $guestCount = null, ?string $notes = null, ?int $openedBy = null): DineSession`
  - `ensureOpenForTable(DiningTable $table, int $openedBy): DineSession`
  - `lockOpenSessionForTable(DiningTable $table): ?DineSession`
  - `close(DineSession $session): void`
  - `closeIfIdle(DineSession $session): bool`
  - `move(DineSession $session, DiningTable $target): DineSession`
  - `merge(DineSession $source, DineSession $target, ?int $actorId = null): DineSession`
  - `occupancyForTables(iterable $tables): array`
  - `assertOutletAccess(DiningTable $table, ?Outlet $outlet): void`

- [ ] **Step 1: Write the failing session service test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class DineSessionServiceTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private DiningTable $table;

    private DiningTable $target;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();

        Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja 1',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $this->target = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja 2',
            'is_active' => true,
            'capacity' => 4,
        ]);
    }

    public function test_open_rejects_a_second_open_session_on_the_same_table(): void
    {
        $service = app(DineSessionService::class);
        $service->open($this->table, 2, 'Dinner', $this->admin->id);

        $this->expectException(ValidationException::class);
        $service->open($this->table, 3, null, $this->admin->id);
    }

    public function test_occupancy_lists_open_session_totals(): void
    {
        $service = app(DineSessionService::class);
        $session = $service->open($this->table, 4, null, $this->admin->id);
        DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
            'subtotal' => 25000,
            'grand_total' => 25000,
        ]);

        $occupancy = $service->occupancyForTables([$this->table]);

        $this->assertSame($session->id, $occupancy[$this->table->id]['session_id']);
        $this->assertSame(4, $occupancy[$this->table->id]['guest_count']);
        $this->assertSame(1, $occupancy[$this->table->id]['open_bill_count']);
        $this->assertSame(25000, $occupancy[$this->table->id]['running_total']);
    }

    public function test_move_rejects_an_occupied_target_table(): void
    {
        $service = app(DineSessionService::class);
        $source = $service->open($this->table, 2, null, $this->admin->id);
        $service->open($this->target, 2, null, $this->admin->id);

        $this->expectException(ValidationException::class);
        $service->move($source, $this->target);
    }

    public function test_merge_moves_open_bills_renumbers_and_closes_source(): void
    {
        $service = app(DineSessionService::class);
        $source = $service->open($this->table, 2, null, $this->admin->id);
        $target = $service->open($this->target, 2, null, $this->admin->id);

        $sourceBill = DineBill::create([
            'dine_session_id' => $source->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);
        DineBill::create([
            'dine_session_id' => $target->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_SETTLED,
        ]);
        DineBill::create([
            'dine_session_id' => $target->id,
            'sequence' => 2,
            'status' => DineBill::STATUS_VOID,
        ]);

        $merged = $service->merge($source, $target, $this->admin->id);

        $this->assertSame(DineSession::STATUS_CLOSED, $source->fresh()->status);
        $this->assertSame($target->id, $source->fresh()->merged_into_session_id);
        $this->assertSame($merged->id, $sourceBill->fresh()->dine_session_id);
        $this->assertSame(3, $sourceBill->fresh()->sequence);
    }

    public function test_close_rejects_session_with_open_bill_and_allows_idle_close(): void
    {
        $service = app(DineSessionService::class);
        $session = $service->open($this->table, 2, null, $this->admin->id);
        DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);

        try {
            $service->close($session);
            $this->fail('Expected ValidationException for session with open bill.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('session', $exception->errors());
        }

        $session->bills()->update(['status' => DineBill::STATUS_SETTLED]);
        $session->bills()->update(['status' => DineBill::STATUS_VOID]);
        $service->close($session->fresh());

        $this->assertSame(DineSession::STATUS_CLOSED, $session->fresh()->status);
        $this->assertNotNull($session->fresh()->closed_at);
        $this->assertSame($this->table->id, $this->table->id);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineSessionServiceTest
```

Expected: failure because `App\Services\DineSessionService` does not exist.

- [ ] **Step 3: Implement `DineSessionService`**

```php
<?php

namespace App\Services;

use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DineSessionService
{
    public function __construct(private readonly OutletAccessService $outletAccess) {}

    public function open(
        DiningTable $table,
        ?int $guestCount = null,
        ?string $notes = null,
        ?int $openedBy = null
    ): DineSession {
        return DB::transaction(function () use ($table, $guestCount, $notes, $openedBy) {
            $locked = DiningTable::query()->lockForUpdate()->findOrFail($table->id);

            if (! $locked->is_active) {
                throw ValidationException::withMessages([
                    'table' => 'Meja tidak aktif.',
                ]);
            }

            $existing = DineSession::query()
                ->where('dine_table_id', $locked->id)
                ->where('status', DineSession::STATUS_OPEN)
                ->lockForUpdate()
                ->exists();

            if ($existing) {
                throw ValidationException::withMessages([
                    'table' => 'Meja sudah memiliki sesi aktif.',
                ]);
            }

            return DineSession::create([
                'dine_table_id' => $locked->id,
                'status' => DineSession::STATUS_OPEN,
                'guest_count' => $guestCount,
                'opened_by' => $openedBy,
                'opened_at' => now(),
                'notes' => $notes,
            ]);
        });
    }

    public function ensureOpenForTable(DiningTable $table, int $openedBy): DineSession
    {
        return DB::transaction(function () use ($table, $openedBy) {
            $locked = DiningTable::query()->lockForUpdate()->findOrFail($table->id);

            $session = DineSession::query()
                ->where('dine_table_id', $locked->id)
                ->where('status', DineSession::STATUS_OPEN)
                ->lockForUpdate()
                ->first();

            if ($session) {
                return $session;
            }

            return DineSession::create([
                'dine_table_id' => $locked->id,
                'status' => DineSession::STATUS_OPEN,
                'opened_by' => $openedBy,
                'opened_at' => now(),
            ]);
        });
    }

    public function lockOpenSessionForTable(DiningTable $table): ?DineSession
    {
        return DineSession::query()
            ->where('dine_table_id', $table->id)
            ->where('status', DineSession::STATUS_OPEN)
            ->lockForUpdate()
            ->first();
    }

    public function close(DineSession $session): void
    {
        DB::transaction(function () use ($session) {
            $locked = DineSession::query()->lockForUpdate()->findOrFail($session->id);

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages([
                    'session' => 'Sesi sudah ditutup.',
                ]);
            }

            if ($locked->bills()->whereIn('status', [
                DineBill::STATUS_OPEN,
                DineBill::STATUS_PENDING_APPROVAL,
            ])->exists()) {
                throw ValidationException::withMessages([
                    'session' => 'Sesi masih memiliki bill yang belum selesai.',
                ]);
            }

            $locked->update([
                'status' => DineSession::STATUS_CLOSED,
                'closed_at' => now(),
            ]);
        });
    }

    public function closeIfIdle(DineSession $session): bool
    {
        return DB::transaction(function () use ($session) {
            $locked = DineSession::query()->lockForUpdate()->findOrFail($session->id);

            if (! $locked->isOpen()) {
                return false;
            }

            if ($locked->bills()->whereIn('status', [
                DineBill::STATUS_OPEN,
                DineBill::STATUS_PENDING_APPROVAL,
            ])->exists()) {
                return false;
            }

            $locked->update([
                'status' => DineSession::STATUS_CLOSED,
                'closed_at' => now(),
            ]);

            return true;
        });
    }

    public function move(DineSession $session, DiningTable $target): DineSession
    {
        return DB::transaction(function () use ($session, $target) {
            $tableIds = collect([$session->dine_table_id, $target->id])->sort()->values()->all();

            DiningTable::query()
                ->whereIn('id', $tableIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            $locked = DineSession::query()->lockForUpdate()->findOrFail($session->id);

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages([
                    'session' => 'Sesi sudah ditutup.',
                ]);
            }

            $this->assertNoPendingApproval($locked);

            $target = DiningTable::query()->findOrFail($target->id);

            if (! $target->is_active) {
                throw ValidationException::withMessages([
                    'table' => 'Meja tujuan tidak aktif.',
                ]);
            }

            $sourceOutlet = $locked->table?->area?->outlet_id;
            $targetOutlet = $target->area?->outlet_id;

            if ((int) $sourceOutlet !== (int) $targetOutlet) {
                throw ValidationException::withMessages([
                    'table' => 'Meja tujuan harus berada di outlet yang sama.',
                ]);
            }

            $occupied = DineSession::query()
                ->where('dine_table_id', $target->id)
                ->where('status', DineSession::STATUS_OPEN)
                ->exists();

            if ($occupied) {
                throw ValidationException::withMessages([
                    'table' => 'Meja tujuan sedang terpakai.',
                ]);
            }

            $locked->update(['dine_table_id' => $target->id]);

            return $locked->fresh();
        });
    }

    public function merge(DineSession $source, DineSession $target, ?int $actorId = null): DineSession
    {
        return DB::transaction(function () use ($source, $target) {
            $sessions = DineSession::query()
                ->whereIn('id', [$source->id, $target->id])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $source = $sessions->get($source->id);
            $target = $sessions->get($target->id);

            if (! $source?->isOpen() || ! $target?->isOpen()) {
                throw ValidationException::withMessages([
                    'session' => 'Kedua sesi harus aktif untuk digabung.',
                ]);
            }

            $this->assertSameOutlet($source, $target);
            $this->assertNoPendingApproval($source);
            $this->assertNoPendingApproval($target);

            $nextSequence = ((int) DineBill::query()
                ->where('dine_session_id', $target->id)
                ->max('sequence')) + 1;

            $sourceBills = DineBill::query()
                ->where('dine_session_id', $source->id)
                ->where('status', DineBill::STATUS_OPEN)
                ->orderBy('sequence')
                ->lockForUpdate()
                ->get();

            foreach ($sourceBills as $bill) {
                $bill->update([
                    'dine_session_id' => $target->id,
                    'sequence' => $nextSequence++,
                ]);
            }

            $movedBillIds = $sourceBills->pluck('id');
            $movedOrderIds = DineOrderItem::query()
                ->whereIn('dine_bill_id', $movedBillIds)
                ->pluck('dine_order_id')
                ->unique()
                ->values();

            if ($movedOrderIds->isNotEmpty()) {
                DineOrder::query()
                    ->whereIn('id', $movedOrderIds)
                    ->update(['dine_session_id' => $target->id]);
            }

            $source->update([
                'status' => DineSession::STATUS_CLOSED,
                'closed_at' => now(),
                'merged_into_session_id' => $target->id,
            ]);

            return $target->fresh();
        });
    }

    public function occupancyForTables(iterable $tables): array
    {
        $tableIds = collect($tables)->pluck('id')->all();

        return DineSession::query()
            ->with('bills')
            ->whereIn('dine_table_id', $tableIds)
            ->where('status', DineSession::STATUS_OPEN)
            ->get()
            ->mapWithKeys(function (DineSession $session) {
                return [
                    $session->dine_table_id => [
                        'session_id' => $session->id,
                        'guest_count' => $session->guest_count,
                        'opened_at' => $session->opened_at?->toISOString(),
                        'open_bill_count' => $session->bills->whereIn('status', [
                            DineBill::STATUS_OPEN,
                            DineBill::STATUS_PENDING_APPROVAL,
                        ])->count(),
                        'running_total' => (int) $session->bills
                            ->whereNotIn('status', [DineBill::STATUS_VOID])
                            ->sum('grand_total'),
                    ],
                ];
            })
            ->all();
    }

    public function assertOutletAccess(DiningTable $table, ?Outlet $outlet): void
    {
        $outletId = $table->area?->outlet_id;

        if ($outletId !== null && $outlet && (int) $outletId !== (int) $outlet->id) {
            throw ValidationException::withMessages([
                'outlet' => 'Meja berada di outlet yang berbeda dengan shift kasir.',
            ]);
        }
    }

    private function assertNoPendingApproval(DineSession $session): void
    {
        if ($session->bills()->where('status', DineBill::STATUS_PENDING_APPROVAL)->exists()) {
            throw ValidationException::withMessages([
                'session' => 'Sesi memiliki bill yang menunggu approval diskon.',
            ]);
        }
    }

    private function assertSameOutlet(DineSession $source, DineSession $target): void
    {
        $sourceOutlet = $source->table?->area?->outlet_id;
        $targetOutlet = $target->table?->area?->outlet_id;

        if ((int) $sourceOutlet !== (int) $targetOutlet) {
            throw ValidationException::withMessages([
                'session' => 'Sesi harus berada di outlet yang sama.',
            ]);
        }
    }
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineSessionServiceTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Services/DineSessionService.php tests/Feature/DineIn/DineSessionServiceTest.php
git commit -m "feat(dine-in): add table session service"
```

---

### Task 3: DineBillService

**Files**
- Create: `app/Services/DineBillService.php`
- Test: `tests/Feature/DineIn/DineBillServiceTest.php`

**Interfaces**
- Consumes: `DineBill`, `DineSession`, `DineOrder`, `DineOrderItem`, `ProductBatch`, `ProductWarehouse`, `StockMutationService`, `AuditLogService`, `DineSessionService`.
- Produces:
  - `openBillForSession(DineSession $session, ?int $createdBy = null): DineBill`
  - `createNextBill(DineSession $session, ?int $createdBy = null): DineBill`
  - `recomputeTotals(DineBill $bill): DineBill`
  - `split(DineBill $bill, array $itemIds, ?int $userId = null): DineBill`
  - `voidItem(DineBill $bill, DineOrderItem $item, string $reason, int $userId, int $warehouseId): void`
  - `completeOrdersForBill(DineBill $bill): void`
  - `voidIfEmpty(DineBill $bill): bool`
  - `assertBillModifiable(DineBill $bill): void`

- [ ] **Step 1: Write the failing bill service test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\ProductWarehouse;
use App\Models\StockMutation;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DineBillService;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class DineBillServiceTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $admin;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    private DineSession $session;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Bill',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $this->session = app(DineSessionService::class)->open(
            $this->table,
            2,
            null,
            $this->admin->id,
        );
    }

    private function createProduct(int $stock = 20): Product
    {
        self::$seq++;

        $product = Product::create([
            'title' => 'Menu '.self::$seq,
            'sku' => 'SKU-BILL-'.self::$seq,
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => $stock,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-BILL-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => 0,
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => $stock]);

        return $product;
    }

    private function createItem(DineBill $bill, Product $product, int $qty = 1, int $unitCost = 4000): DineOrder
    {
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $this->session->id,
            'access_token' => 'bill-token-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
            'subtotal' => $product->sell_price * $qty,
        ]);

        $order->items()->create([
            'dine_bill_id' => $bill->id,
            'product_id' => $product->id,
            'qty' => $qty,
            'price' => $product->sell_price,
            'unit_cost' => $unitCost,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);

        return $order;
    }

    public function test_create_next_bill_uses_the_next_sequence(): void
    {
        $service = app(DineBillService::class);
        $first = $service->createNextBill($this->session, $this->admin->id);
        $second = $service->createNextBill($this->session, $this->admin->id);

        $this->assertSame(1, $first->sequence);
        $this->assertSame(2, $second->sequence);
        $this->assertSame(DineBill::STATUS_OPEN, $second->status);
    }

    public function test_split_moves_selected_items_and_voids_emptied_source(): void
    {
        $service = app(DineBillService::class);
        $bill = $service->createNextBill($this->session, $this->admin->id);
        $product = $this->createProduct();
        $order = $this->createItem($bill, $product, 2);
        $item = $order->items()->first();
        $service->recomputeTotals($bill);

        $newBill = $service->split($bill, [$item->id], $this->admin->id);

        $this->assertSame($newBill->id, $item->fresh()->dine_bill_id);
        $this->assertSame(2, $newBill->sequence);
        $this->assertSame(DineBill::STATUS_VOID, $bill->fresh()->status);
        $this->assertSame(20000, $newBill->fresh()->subtotal);
    }

    public function test_split_rejects_pending_approval_bill(): void
    {
        $service = app(DineBillService::class);
        $bill = $service->createNextBill($this->session, $this->admin->id);
        $product = $this->createProduct();
        $order = $this->createItem($bill, $product);
        $bill->update(['status' => DineBill::STATUS_PENDING_APPROVAL]);

        $this->expectException(ValidationException::class);
        $service->split($bill, [$order->items()->first()->id], $this->admin->id);
    }

    public function test_void_item_restores_stock_batches_writes_mutation_and_voids_empty_bill(): void
    {
        $service = app(DineBillService::class);
        $bill = $service->createNextBill($this->session, $this->admin->id);
        $product = $this->createProduct(20);
        $order = $this->createItem($bill, $product, 2);
        $item = $order->items()->first();

        $product->decrement('stock', 2);
        ProductWarehouse::where('product_id', $product->id)
            ->where('warehouse_id', $this->warehouse->id)
            ->decrement('stock', 2);
        $batch = ProductBatch::create([
            'product_id' => $product->id,
            'warehouse_id' => $this->warehouse->id,
            'batch_number' => 'B-1',
            'received_at' => now()->subDay(),
            'stock' => 18,
        ]);
        $item->batchAllocations()->create([
            'product_batch_id' => $batch->id,
            'qty' => 2,
        ]);

        $service->voidItem($bill, $item, 'Salah input', $this->admin->id, $this->warehouse->id);

        $this->assertNotNull($item->fresh()->voided_at);
        $this->assertSame(20, $product->fresh()->stock);
        $this->assertSame(20, ProductWarehouse::where('product_id', $product->id)
            ->where('warehouse_id', $this->warehouse->id)->first()->stock);
        $this->assertSame(20, $batch->fresh()->stock);
        $this->assertDatabaseHas('stock_mutations', [
            'product_id' => $product->id,
            'reference_type' => 'dine_bill',
            'reference_id' => $bill->id,
            'mutation_type' => 'in',
            'qty' => 2,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'event' => 'dine_bill.item_voided',
            'auditable_id' => $bill->id,
        ]);
        $this->assertSame(DineBill::STATUS_VOID, $bill->fresh()->status);
        $this->assertSame(DineOrder::STATUS_CANCELLED, $order->fresh()->status);
        $this->assertSame(DineSession::STATUS_CLOSED, $this->session->fresh()->status);
    }

    public function test_void_requires_a_reason(): void
    {
        $service = app(DineBillService::class);
        $bill = $service->createNextBill($this->session, $this->admin->id);
        $product = $this->createProduct();
        $order = $this->createItem($bill, $product);

        $this->expectException(ValidationException::class);
        $service->voidItem($bill, $order->items()->first(), '   ', $this->admin->id, $this->warehouse->id);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineBillServiceTest
```

Expected: failure because `App\Services\DineBillService` does not exist.

- [ ] **Step 3: Implement `DineBillService`**

```php
<?php

namespace App\Services;

use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DineSession;
use App\Models\ProductBatch;
use App\Models\ProductWarehouse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DineBillService
{
    public function __construct(
        private readonly StockMutationService $stockMutationService,
        private readonly AuditLogService $auditLogService,
        private readonly DineSessionService $sessionService,
    ) {}

    public function openBillForSession(DineSession $session, ?int $createdBy = null): DineBill
    {
        $bill = DineBill::query()
            ->where('dine_session_id', $session->id)
            ->where('status', DineBill::STATUS_OPEN)
            ->orderBy('sequence')
            ->lockForUpdate()
            ->first();

        return $bill ?? $this->createNextBill($session, $createdBy);
    }

    public function createNextBill(DineSession $session, ?int $createdBy = null): DineBill
    {
        return DB::transaction(function () use ($session, $createdBy) {
            $locked = DineSession::query()->lockForUpdate()->findOrFail($session->id);
            $next = ((int) DineBill::query()
                ->where('dine_session_id', $locked->id)
                ->max('sequence')) + 1;

            return DineBill::create([
                'dine_session_id' => $locked->id,
                'sequence' => $next,
                'status' => DineBill::STATUS_OPEN,
                'created_by' => $createdBy,
            ]);
        });
    }

    public function recomputeTotals(DineBill $bill): DineBill
    {
        $subtotal = (int) $bill->items()
            ->whereNull('voided_at')
            ->get()
            ->sum(fn (DineOrderItem $item) => $item->price * $item->qty);

        $bill->update([
            'subtotal' => $subtotal,
            'grand_total' => max(0, $subtotal - (int) $bill->discount_total) + (int) $bill->tax_total,
        ]);

        return $bill->fresh();
    }

    public function split(DineBill $bill, array $itemIds, ?int $userId = null): DineBill
    {
        return DB::transaction(function () use ($bill, $itemIds, $userId) {
            $locked = DineBill::query()->lockForUpdate()->findOrFail($bill->id);
            $this->assertBillModifiable($locked);

            $ids = collect($itemIds)->map(fn ($id) => (int) $id)->unique()->values();

            if ($ids->isEmpty()) {
                throw ValidationException::withMessages([
                    'items' => 'Pilih minimal satu item untuk dipindahkan.',
                ]);
            }

            $items = DineOrderItem::query()
                ->where('dine_bill_id', $locked->id)
                ->whereIn('id', $ids)
                ->whereNull('voided_at')
                ->lockForUpdate()
                ->get();

            if ($items->count() !== $ids->count()) {
                throw ValidationException::withMessages([
                    'items' => 'Item yang dipilih tidak valid atau sudah void.',
                ]);
            }

            $newBill = $this->createNextBill($locked->session, $userId);

            DineOrderItem::whereIn('id', $items->pluck('id'))->update([
                'dine_bill_id' => $newBill->id,
            ]);

            $this->recomputeTotals($newBill);
            $this->recomputeTotals($locked);

            if ($locked->items()->whereNull('voided_at')->count() === 0) {
                $locked->update(['status' => DineBill::STATUS_VOID]);
            }

            return $newBill->fresh();
        });
    }

    public function voidItem(
        DineBill $bill,
        DineOrderItem $item,
        string $reason,
        int $userId,
        int $warehouseId
    ): void {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'Alasan void wajib diisi.',
            ]);
        }

        DB::transaction(function () use ($bill, $item, $reason, $userId, $warehouseId) {
            $lockedBill = DineBill::query()->lockForUpdate()->findOrFail($bill->id);
            $this->assertBillModifiable($lockedBill);

            $lockedItem = DineOrderItem::query()
                ->with('product.components')
                ->lockForUpdate()
                ->findOrFail($item->id);

            if ((int) $lockedItem->dine_bill_id !== (int) $lockedBill->id) {
                throw ValidationException::withMessages([
                    'item' => 'Item bukan milik bill ini.',
                ]);
            }

            if ($lockedItem->isVoided()) {
                throw ValidationException::withMessages([
                    'item' => 'Item sudah void.',
                ]);
            }

            $this->restoreStock($lockedItem, $lockedBill, $warehouseId, $userId);

            $lockedItem->update([
                'voided_at' => now(),
                'voided_by' => $userId,
                'void_reason' => $reason,
            ]);

            $this->auditLogService->log(
                event: 'dine_bill.item_voided',
                module: 'dine-in',
                auditable: $lockedBill,
                description: "Void item {$lockedItem->product?->title} pada bill #{$lockedBill->sequence}",
                before: ['voided_at' => null],
                after: [
                    'item_id' => $lockedItem->id,
                    'voided_at' => now()->toISOString(),
                    'voided_by' => $userId,
                    'void_reason' => $reason,
                ],
            );

            $this->recomputeTotals($lockedBill);
            $this->voidIfEmpty($lockedBill);
            $this->completeOrdersForBill($lockedBill->fresh());
            $this->sessionService->closeIfIdle($lockedBill->session);
        });
    }

    public function voidIfEmpty(DineBill $bill): bool
    {
        if ($bill->items()->whereNull('voided_at')->count() > 0) {
            return false;
        }

        $bill->update(['status' => DineBill::STATUS_VOID]);

        return true;
    }

    public function completeOrdersForBill(DineBill $bill): void
    {
        $orderIds = $bill->items()->pluck('dine_order_id')->unique()->filter()->values();

        DineOrder::query()->whereIn('id', $orderIds)->get()->each(function (DineOrder $order) {
            $items = $order->items()->with('bill')->get();

            $hasOpenItem = $items->contains(function (DineOrderItem $item) {
                if ($item->isVoided() || ! $item->bill) {
                    return false;
                }

                return in_array($item->bill->status, [
                    DineBill::STATUS_OPEN,
                    DineBill::STATUS_PENDING_APPROVAL,
                ], true);
            });

            if ($hasOpenItem) {
                return;
            }

            $allVoided = $items->every(fn (DineOrderItem $item) => $item->isVoided());
            $order->update([
                'status' => $allVoided
                    ? DineOrder::STATUS_CANCELLED
                    : DineOrder::STATUS_COMPLETED,
            ]);
        });
    }

    public function assertBillModifiable(DineBill $bill): void
    {
        if ($bill->status !== DineBill::STATUS_OPEN) {
            throw ValidationException::withMessages([
                'bill' => 'Bill tidak dapat diubah pada status '.$bill->status.'.',
            ]);
        }
    }

    private function restoreStock(
        DineOrderItem $item,
        DineBill $bill,
        int $warehouseId,
        int $userId
    ): void {
        $product = $item->product;

        if (! $product) {
            return;
        }

        if ($product->is_composite) {
            foreach ($product->components as $component) {
                $qty = (int) round((float) $component->pivot->qty * (int) $item->qty);
                $pivot = ProductWarehouse::query()
                    ->where('product_id', $component->id)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();
                $before = $pivot ? (int) $pivot->stock : (int) $component->stock;

                $pivot?->increment('stock', $qty);
                $component->increment('stock', $qty);

                $this->stockMutationService->recordMutation(
                    product: $component,
                    warehouseId: $warehouseId,
                    referenceType: 'dine_bill',
                    referenceId: $bill->id,
                    mutationType: 'in',
                    qty: $qty,
                    stockBefore: $before,
                    stockAfter: $before + $qty,
                    notes: "Void item bill #{$bill->sequence} (komponen komposit {$product->title})",
                    userId: $userId,
                );
            }

            return;
        }

        if (! $product->tracksStock()) {
            return;
        }

        $qty = $item->baseQuantity();
        $pivot = ProductWarehouse::query()
            ->where('product_id', $product->id)
            ->where('warehouse_id', $warehouseId)
            ->lockForUpdate()
            ->first();
        $before = $pivot ? (int) $pivot->stock : (int) $product->stock;

        $pivot?->increment('stock', $qty);
        $product->increment('stock', $qty);

        $this->stockMutationService->recordMutation(
            product: $product,
            warehouseId: $warehouseId,
            referenceType: 'dine_bill',
            referenceId: $bill->id,
            mutationType: 'in',
            qty: $qty,
            stockBefore: $before,
            stockAfter: $before + $qty,
            notes: "Void item bill #{$bill->sequence}",
            userId: $userId,
        );

        foreach ($item->batchAllocations()->lockForUpdate()->get() as $allocation) {
            ProductBatch::query()
                ->whereKey($allocation->product_batch_id)
                ->lockForUpdate()
                ->first()
                ?->increment('stock', (int) $allocation->qty);
        }
    }
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineBillServiceTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Services/DineBillService.php tests/Feature/DineIn/DineBillServiceTest.php
git commit -m "feat(dine-in): add bill totals, split, and void service"
```

---

### Task 4: DineOrderService Accept Refactor

**Files**
- Modify: `app/Services/DineOrderService.php`
- Modify: `tests/Feature/DineIn/DineOrderTest.php`
- Test: `tests/Feature/DineIn/DineOrderAcceptTest.php`

**Interfaces**
- Consumes: `DineSessionService::ensureOpenForTable()`, `DineBillService::openBillForSession()`, `DineBillService::recomputeTotals()`, `StockMutationService::recordMutation()`.
- Produces: `accept(DineOrder $order): void` unchanged signature; no Transaction, TransactionDetail, or Profit rows. `reject(DineOrder $order, ?string $reason = null): void` unchanged.

- [ ] **Step 1: Write the failing accept test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItemBatchAllocation;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\ProductWarehouse;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineOrderService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class DineOrderAcceptTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $cashier;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Accept',
            'is_active' => true,
            'capacity' => 4,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
    }

    private function createProduct(int $stock = 20, int $buyPrice = 4000): Product
    {
        self::$seq++;
        $product = Product::create([
            'title' => 'Menu Accept '.self::$seq,
            'sku' => 'SKU-ACC-'.self::$seq,
            'buy_price' => $buyPrice,
            'sell_price' => 10000,
            'stock' => $stock,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-ACC-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => 0,
            'tax_type' => 'exclusive',
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => $stock]);

        return $product;
    }

    private function createOrder(Product $product, int $qty = 2): DineOrder
    {
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'access_token' => 'acc-'.uniqid(),
            'status' => DineOrder::STATUS_SUBMITTED,
            'source' => DineOrder::SOURCE_QR,
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'subtotal' => $product->sell_price * $qty,
            'item_count' => $qty,
            'submitted_at' => now(),
        ]);
        $order->items()->create([
            'product_id' => $product->id,
            'qty' => $qty,
            'price' => $product->sell_price,
        ]);

        return $order;
    }

    public function test_accept_creates_session_and_bill_without_transaction(): void
    {
        $product = $this->createProduct();
        $order = $this->createOrder($product, 2);

        app(DineOrderService::class)->accept($order);

        $order = $order->fresh();
        $this->assertSame(DineOrder::STATUS_ACCEPTED, $order->status);
        $this->assertNotNull($order->dine_session_id);
        $this->assertNull($order->transaction_id);
        $this->assertSame(0, Transaction::count());
        $this->assertSame(DineOrder::SOURCE_QR, $order->source);

        $bill = DineBill::where('dine_session_id', $order->dine_session_id)->firstOrFail();
        $this->assertSame(20000, $bill->subtotal);
        $this->assertSame($bill->id, $order->items()->first()->dine_bill_id);

        $item = $order->items()->first();
        $this->assertSame(4000, $item->unit_cost);
        $this->assertSame('exclusive', $item->tax_type);
        $this->assertSame(18, $product->fresh()->stock);
    }

    public function test_accept_records_batch_allocations_in_the_dine_table(): void
    {
        $product = $this->createProduct(20);
        $batch = ProductBatch::create([
            'product_id' => $product->id,
            'warehouse_id' => $this->warehouse->id,
            'batch_number' => 'B-ACC',
            'received_at' => now()->subDay(),
            'stock' => 20,
        ]);
        $order = $this->createOrder($product, 3);

        app(DineOrderService::class)->accept($order);

        $item = $order->fresh()->items()->first();
        $this->assertSame(17, $batch->fresh()->stock);
        $this->assertDatabaseHas('dine_order_item_batch_allocations', [
            'dine_order_item_id' => $item->id,
            'product_batch_id' => $batch->id,
            'qty' => 3,
        ]);
        $this->assertSame(1, DineOrderItemBatchAllocation::count());
        $this->assertSame(0, \DB::table('transaction_detail_batch_allocations')->count());
    }

    public function test_accept_aborts_when_stock_is_insufficient(): void
    {
        $product = $this->createProduct(20);
        $order = $this->createOrder($product, 5);

        ProductWarehouse::where('product_id', $product->id)
            ->where('warehouse_id', $this->warehouse->id)
            ->update(['stock' => 2]);
        $product->update(['stock' => 2]);

        try {
            app(DineOrderService::class)->accept($order);
            $this->fail('Expected ValidationException for insufficient stock.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('stock', $exception->errors());
        }

        $this->assertSame(DineOrder::STATUS_SUBMITTED, $order->fresh()->status);
        $this->assertNull($order->fresh()->dine_session_id);
        $this->assertSame(0, DineSession::count());
        $this->assertSame(0, DineBill::count());
        $this->assertSame(2, $product->fresh()->stock);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineOrderAcceptTest
```

Expected: failure because accept still creates a Transaction and does not assign a session/bill.

- [ ] **Step 3: Replace `DineOrderService` with the refactored implementation**

```php
<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\ProductBatch;
use App\Models\ProductWarehouse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DineOrderService
{
    public function __construct(
        private readonly StockMutationService $stockMutationService,
        private readonly DineSessionService $sessionService,
        private readonly DineBillService $billService,
    ) {}

    public function accept(DineOrder $order): void
    {
        $cashierId = $order->cashier_id ?? auth()->id();
        $shift = CashierShift::with('warehouse.outlet')
            ->where('user_id', $cashierId)
            ->open()
            ->first();

        if (! $shift) {
            throw ValidationException::withMessages([
                'shift' => 'Tidak ada shift kasir aktif. Buka shift terlebih dahulu sebelum menerima pesanan.',
            ]);
        }

        $warehouseId = $shift->warehouse_id;

        DB::transaction(function () use ($order, $shift, $warehouseId, $cashierId) {
            $order = DineOrder::with(['items.product.components', 'items.modifiers', 'table.area.outlet'])
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            $tableOutletId = $order->table?->area?->outlet_id;
            $shiftOutletId = $shift->warehouse?->outlet_id;

            if ($tableOutletId && $shiftOutletId && (int) $tableOutletId !== (int) $shiftOutletId) {
                throw ValidationException::withMessages([
                    'shift' => 'Shift kasir harus berada di outlet yang sama dengan meja.',
                ]);
            }

            $session = $this->sessionService->ensureOpenForTable($order->table, $cashierId);
            $bill = $this->billService->openBillForSession($session, $cashierId);

            foreach ($order->items as $item) {
                $product = $item->product;
                $unitCost = $product->is_composite
                    ? (int) round($product->components->sum(
                        fn ($component) => $component->buy_price * (float) $component->pivot->qty
                    ))
                    : (int) round($product->buy_price * (float) ($item->conversion_factor ?? 1));

                $item->update([
                    'dine_bill_id' => $bill->id,
                    'unit_cost' => $unitCost,
                    'tax_type' => $product->tax_type ?? 'exclusive',
                    'tax_rate' => $product->tax_rate ?? 0,
                ]);

                $this->consumeStock($order, $item, $product, $warehouseId, $cashierId);
            }

            $order->update([
                'status' => DineOrder::STATUS_ACCEPTED,
                'cashier_id' => $cashierId,
                'dine_session_id' => $session->id,
                'source' => DineOrder::SOURCE_QR,
            ]);

            $this->billService->recomputeTotals($bill);
        });
    }

    public function reject(DineOrder $order, ?string $reason = null): void
    {
        $order->update([
            'status' => DineOrder::STATUS_REJECTED,
            'notes' => $order->notes
                ? "{$order->notes}\n[Penolakan: {$reason}]"
                : "[Penolakan: {$reason}]",
        ]);
    }

    private function consumeStock(
        DineOrder $order,
        $item,
        $product,
        int $warehouseId,
        int $userId
    ): void {
        if ($product->is_composite) {
            foreach ($product->components as $component) {
                $componentQty = (int) round((float) $component->pivot->qty * (int) $item->qty);
                $pivot = ProductWarehouse::query()
                    ->where('product_id', $component->id)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();
                $available = $pivot ? (int) $pivot->stock : (int) $component->stock;

                if ($available < $componentQty) {
                    throw ValidationException::withMessages([
                        'stock' => "Stok komponen {$component->title} tidak mencukupi (tersedia: {$available}).",
                    ]);
                }

                $pivot?->decrement('stock', $componentQty);
                $component->decrement('stock', $componentQty);

                $this->stockMutationService->recordMutation(
                    product: $component,
                    warehouseId: $warehouseId,
                    referenceType: 'dine_order',
                    referenceId: $order->id,
                    mutationType: 'out',
                    qty: $componentQty,
                    stockBefore: $available,
                    stockAfter: $available - $componentQty,
                    notes: "Pesanan dine-in #{$order->id} (komponen komposit {$product->title})",
                    userId: $userId,
                );
            }

            return;
        }

        if (! $product->tracksStock()) {
            return;
        }

        $baseQty = $item->baseQuantity();
        $pivot = ProductWarehouse::query()
            ->where('product_id', $product->id)
            ->where('warehouse_id', $warehouseId)
            ->lockForUpdate()
            ->first();
        $available = $pivot ? (int) $pivot->stock : (int) $product->stock;

        if ($available < $baseQty) {
            throw ValidationException::withMessages([
                'stock' => "Stok {$product->title} tidak mencukupi (tersedia: {$available}).",
            ]);
        }

        $pivot?->decrement('stock', $baseQty);
        $product->decrement('stock', $baseQty);

        $this->stockMutationService->recordMutation(
            product: $product,
            warehouseId: $warehouseId,
            referenceType: 'dine_order',
            referenceId: $order->id,
            mutationType: 'out',
            qty: $baseQty,
            stockBefore: $available,
            stockAfter: $available - $baseQty,
            notes: "Pesanan dine-in #{$order->id}",
            userId: $userId,
        );

        $batches = ProductBatch::query()
            ->where('product_id', $product->id)
            ->where('warehouse_id', $warehouseId)
            ->where('stock', '>', 0)
            ->where(function (Builder $query) {
                $query->whereNull('expired_at')->orWhere('expired_at', '>', now());
            })
            ->orderBy('expired_at')
            ->orderBy('received_at')
            ->lockForUpdate()
            ->get();

        if ($batches->isEmpty()) {
            return;
        }

        $covered = (int) $batches->sum('stock');

        if ($covered < $baseQty) {
            throw ValidationException::withMessages([
                'stock' => "Stok batch {$product->title} tidak mencukupi. Tersedia: {$covered}.",
            ]);
        }

        $remaining = $baseQty;

        foreach ($batches as $batch) {
            if ($remaining <= 0) {
                break;
            }

            $take = min((int) $batch->stock, $remaining);
            $batch->decrement('stock', $take);
            $remaining -= $take;

            $item->batchAllocations()->create([
                'product_batch_id' => $batch->id,
                'qty' => $take,
            ]);
        }
    }
}
```

- [ ] **Step 4: Update the existing accept tests for the new timing**

In `tests/Feature/DineIn/DineOrderTest.php`, replace `test_accept_records_transaction_profit_and_stock_mutation()` with:

```php
    public function test_accept_creates_bill_without_transaction_or_profit(): void
    {
        $product = $this->createProduct(50);
        $this->actingAs($this->cashier);
        app(CashierShiftService::class)->openShift($this->cashier, $this->cashier, 0, null, $this->warehouse->id);

        $this->post(route('dine-order.store', $this->table->token), $this->orderPayload([
            ['product_id' => $product->id, 'qty' => 3],
        ]));

        $order = DineOrder::firstOrFail();
        $this->actingAs($this->cashier);
        $this->post(route('dine-orders.accept', $order))->assertSessionHasNoErrors();

        $order = $order->fresh();
        $this->assertNull($order->transaction_id);
        $this->assertSame(0, Transaction::count());
        $this->assertDatabaseHas('dine_bills', [
            'dine_session_id' => $order->dine_session_id,
            'status' => 'open',
            'subtotal' => 30000,
        ]);
        $this->assertDatabaseHas('dine_order_items', [
            'dine_order_id' => $order->id,
            'product_id' => $product->id,
            'qty' => 3,
            'unit_cost' => 5000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);
        $this->assertDatabaseHas('stock_mutations', [
            'product_id' => $product->id,
            'warehouse_id' => $this->warehouse->id,
            'reference_type' => 'dine_order',
            'reference_id' => $order->id,
            'mutation_type' => 'out',
            'qty' => 3,
            'stock_before' => 50,
            'stock_after' => 47,
        ]);
    }
```

Replace the final transaction assertion in `test_accept_decrements_base_units_for_multi_unit_product()`:

```php
        $item = $order->fresh()->items()->first();
        $this->assertSame(12, (float) $item->conversion_factor);
        $this->assertSame(12, $item->baseQuantity());
        $this->assertSame(0, Transaction::count());
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineOrderAcceptTest
rtk php artisan test --filter=DineOrderTest
```

- [ ] **Step 6: Commit**

```bash
git add app/Services/DineOrderService.php tests/Feature/DineIn/DineOrderAcceptTest.php tests/Feature/DineIn/DineOrderTest.php
git commit -m "refactor(dine-in): accept orders into sessions and bills"
```

---

### Task 5: DineStaffOrderService

**Files**
- Create: `app/Services/DineStaffOrderService.php`
- Test: `tests/Feature/DineIn/DineStaffOrderTest.php`

**Interfaces**
- Consumes: `CashierShift`, `Cart`, `PricingService::previewCart()`, `DineSessionService`, `DineBillService`, `StockMutationService`.
- Produces: `submit(int $userId, DineBill $bill): DineOrder`; creates an accepted `source = staff` order, deducts stock, writes batch allocations, deletes the cashier's active carts, and recomputes the bill.

- [ ] **Step 1: Write the failing staff-round test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Cart;
use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineSessionService;
use App\Services\DineStaffOrderService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineStaffOrderTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $cashier;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    private DineSession $session;

    private DineBill $bill;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Staff',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $this->session = app(DineSessionService::class)->open($this->table, 2, null, $this->cashier->id);
        $this->bill = DineBill::create([
            'dine_session_id' => $this->session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
            'created_by' => $this->cashier->id,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
    }

    private function createProduct(int $stock = 20): Product
    {
        self::$seq++;
        $product = Product::create([
            'title' => 'Menu Staff '.self::$seq,
            'sku' => 'SKU-STAFF-'.self::$seq,
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => $stock,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-STAFF-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => 0,
            'tax_type' => 'exclusive',
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => $stock]);

        return $product;
    }

    public function test_submit_cart_creates_accepted_staff_round_and_clears_carts(): void
    {
        $product = $this->createProduct(20);
        Cart::create([
            'cashier_id' => $this->cashier->id,
            'warehouse_id' => $this->warehouse->id,
            'product_id' => $product->id,
            'qty' => 3,
            'price' => 30000,
            'conversion_factor' => 1,
        ]);

        $order = app(DineStaffOrderService::class)->submit($this->cashier->id, $this->bill);

        $this->assertSame(DineOrder::STATUS_ACCEPTED, $order->status);
        $this->assertSame(DineOrder::SOURCE_STAFF, $order->source);
        $this->assertSame($this->session->id, $order->dine_session_id);
        $this->assertSame($this->bill->id, $order->items()->first()->dine_bill_id);
        $this->assertSame(30000, $this->bill->fresh()->subtotal);
        $this->assertSame(17, $product->fresh()->stock);
        $this->assertSame(0, Cart::where('cashier_id', $this->cashier->id)->active()->count());
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineStaffOrderTest
```

Expected: failure because `App\Services\DineStaffOrderService` does not exist.

- [ ] **Step 3: Implement `DineStaffOrderService`**

```php
<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CashierShift;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\ProductBatch;
use App\Models\ProductWarehouse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DineStaffOrderService
{
    public function __construct(
        private readonly PricingService $pricingService,
        private readonly DineSessionService $sessionService,
        private readonly DineBillService $billService,
        private readonly StockMutationService $stockMutationService,
    ) {}

    public function submit(int $userId, DineBill $bill): DineOrder
    {
        $shift = CashierShift::with('warehouse.outlet')
            ->where('user_id', $userId)
            ->open()
            ->first();

        if (! $shift) {
            throw ValidationException::withMessages([
                'shift' => 'Shift kasir belum dibuka.',
            ]);
        }

        return DB::transaction(function () use ($userId, $bill, $shift) {
            $bill = DineBill::query()->lockForUpdate()->findOrFail($bill->id);

            if ($bill->status !== DineBill::STATUS_OPEN) {
                throw ValidationException::withMessages([
                    'bill' => 'Bill tidak dapat menerima pesanan pada status '.$bill->status.'.',
                ]);
            }

            $session = DineSession::query()
                ->with('table.area')
                ->lockForUpdate()
                ->findOrFail($bill->dine_session_id);

            $this->sessionService->assertOutletAccess($session->table, $shift->warehouse?->outlet);

            $carts = Cart::with(['product.components', 'modifiers'])
                ->where('cashier_id', $userId)
                ->active()
                ->lockForUpdate()
                ->get();

            if ($carts->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => 'Keranjang kosong.',
                ]);
            }

            $preview = $this->pricingService->previewCart(
                $carts,
                null,
                null,
                $shift->warehouse?->outlet,
            );
            $pricingByCart = collect($preview['items'])->keyBy('cart_id');

            $order = DineOrder::create([
                'dine_table_id' => $session->dine_table_id,
                'dine_session_id' => $session->id,
                'cashier_id' => $userId,
                'access_token' => (string) \Illuminate\Support\Str::uuid(),
                'status' => DineOrder::STATUS_ACCEPTED,
                'source' => DineOrder::SOURCE_STAFF,
                'payment_option' => DineOrder::PAY_AT_COUNTER,
                'submitted_at' => now(),
                'subtotal' => 0,
                'item_count' => 0,
            ]);

            $subtotal = 0;
            $itemCount = 0;

            foreach ($carts as $cart) {
                $product = $cart->product;
                $line = $pricingByCart->get($cart->id);
                $unitPrice = (int) ($line['effective_unit_price'] ?? round($cart->price / max(1, (int) $cart->qty)));
                $unitCost = $product->is_composite
                    ? (int) round($product->components->sum(
                        fn ($component) => $component->buy_price * (float) $component->pivot->qty
                    ))
                    : (int) round($product->buy_price * (float) ($cart->conversion_factor ?? 1));

                $item = $order->items()->create([
                    'dine_bill_id' => $bill->id,
                    'product_id' => $product->id,
                    'unit_id' => $cart->unit_id,
                    'conversion_factor' => $cart->conversion_factor ?? 1,
                    'qty' => (int) $cart->qty,
                    'price' => $unitPrice,
                    'unit_cost' => $unitCost,
                    'tax_type' => $product->tax_type ?? 'exclusive',
                    'tax_rate' => $product->tax_rate ?? 0,
                    'note' => $cart->note,
                ]);

                $item->modifiers()->createMany(
                    $cart->modifiers->map(fn ($modifier) => [
                        'modifier_id' => $modifier->modifier_id,
                        'modifier_group_id' => $modifier->modifier_group_id,
                        'group_name' => $modifier->group_name,
                        'name' => $modifier->name,
                        'price_delta' => $modifier->price_delta,
                    ])->all()
                );

                $this->consumeStock($order, $item, $product, $shift->warehouse_id, $userId);

                $subtotal += $unitPrice * (int) $cart->qty;
                $itemCount += (int) $cart->qty;
            }

            $order->update([
                'subtotal' => $subtotal,
                'item_count' => $itemCount,
            ]);

            Cart::query()
                ->where('cashier_id', $userId)
                ->active()
                ->whereIn('id', $carts->pluck('id'))
                ->delete();

            $this->billService->recomputeTotals($bill);

            return $order->fresh(['items']);
        });
    }

    private function consumeStock(
        DineOrder $order,
        $item,
        $product,
        int $warehouseId,
        int $userId
    ): void {
        if ($product->is_composite) {
            foreach ($product->components as $component) {
                $componentQty = (int) round((float) $component->pivot->qty * (int) $item->qty);
                $pivot = ProductWarehouse::query()
                    ->where('product_id', $component->id)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();
                $available = $pivot ? (int) $pivot->stock : (int) $component->stock;

                if ($available < $componentQty) {
                    throw ValidationException::withMessages([
                        'stock' => "Stok komponen {$component->title} tidak mencukupi (tersedia: {$available}).",
                    ]);
                }

                $pivot?->decrement('stock', $componentQty);
                $component->decrement('stock', $componentQty);

                $this->stockMutationService->recordMutation(
                    product: $component,
                    warehouseId: $warehouseId,
                    referenceType: 'dine_order',
                    referenceId: $order->id,
                    mutationType: 'out',
                    qty: $componentQty,
                    stockBefore: $available,
                    stockAfter: $available - $componentQty,
                    notes: "Pesanan staff dine-in #{$order->id} (komponen komposit {$product->title})",
                    userId: $userId,
                );
            }

            return;
        }

        if (! $product->tracksStock()) {
            return;
        }

        $baseQty = (int) round((int) $item->qty * (float) ($item->conversion_factor ?? 1));
        $pivot = ProductWarehouse::query()
            ->where('product_id', $product->id)
            ->where('warehouse_id', $warehouseId)
            ->lockForUpdate()
            ->first();
        $available = $pivot ? (int) $pivot->stock : (int) $product->stock;

        if ($available < $baseQty) {
            throw ValidationException::withMessages([
                'stock' => "Stok {$product->title} tidak mencukupi (tersedia: {$available}).",
            ]);
        }

        $pivot?->decrement('stock', $baseQty);
        $product->decrement('stock', $baseQty);

        $this->stockMutationService->recordMutation(
            product: $product,
            warehouseId: $warehouseId,
            referenceType: 'dine_order',
            referenceId: $order->id,
            mutationType: 'out',
            qty: $baseQty,
            stockBefore: $available,
            stockAfter: $available - $baseQty,
            notes: "Pesanan staff dine-in #{$order->id}",
            userId: $userId,
        );

        $batches = ProductBatch::query()
            ->where('product_id', $product->id)
            ->where('warehouse_id', $warehouseId)
            ->where('stock', '>', 0)
            ->where(function (Builder $query) {
                $query->whereNull('expired_at')->orWhere('expired_at', '>', now());
            })
            ->orderBy('expired_at')
            ->orderBy('received_at')
            ->lockForUpdate()
            ->get();

        if ($batches->isEmpty()) {
            return;
        }

        $covered = (int) $batches->sum('stock');

        if ($covered < $baseQty) {
            throw ValidationException::withMessages([
                'stock' => "Stok batch {$product->title} tidak mencukupi. Tersedia: {$covered}.",
            ]);
        }

        $remaining = $baseQty;

        foreach ($batches as $batch) {
            if ($remaining <= 0) {
                break;
            }

            $take = min((int) $batch->stock, $remaining);
            $batch->decrement('stock', $take);
            $remaining -= $take;

            $item->batchAllocations()->create([
                'product_batch_id' => $batch->id,
                'qty' => $take,
            ]);
        }
    }
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineStaffOrderTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Services/DineStaffOrderService.php tests/Feature/DineIn/DineStaffOrderTest.php
git commit -m "feat(dine-in): submit POS carts as staff rounds"
```

---

### Task 6: DineBillSettlementService Core

**Files**
- Create: `app/Support/Dine/DineSettlementContext.php`, `app/Support/Dine/DineSettlementResult.php`, `app/Services/DineBillSettlementService.php`
- Test: `tests/Feature/DineIn/DineBillSettlementTest.php`

**Interfaces**
- Consumes: `CashierShiftService::requireActiveShiftForUser()`, `TaxService::calculateLineItem()`, `DineBillService::completeOrdersForBill()`, `DineSessionService::closeIfIdle()`.
- Produces:
  - `settleCash(DineBill $bill, int $userId, int $cashAmount, ?string $note = null): DineSettlementResult`
  - `DineSettlementResult` exposes `transaction`, `bill`, `subtotal`, `discountTotal`, `taxTotal`, `grandTotal`, `needsDiscountApproval`.

- [ ] **Step 1: Write the failing core settlement test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillSettlementService;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineBillSettlementTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $cashier;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Settle',
            'is_active' => true,
            'capacity' => 4,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
    }

    private function makeBill(
        int $qty = 2,
        int $price = 10000,
        int $buyPrice = 5000,
        string $taxType = 'exclusive',
        float $taxRate = 0
    ): array {
        self::$seq++;
        $product = Product::create([
            'title' => 'Menu Settle '.self::$seq,
            'sku' => 'SKU-SET-'.self::$seq,
            'buy_price' => $buyPrice,
            'sell_price' => $price,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-SET-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => $taxRate,
            'tax_type' => $taxType,
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => 10]);

        $session = app(DineSessionService::class)->open($this->table, 2, null, $this->cashier->id);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
            'subtotal' => $price * $qty,
            'grand_total' => $price * $qty,
        ]);
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $session->id,
            'access_token' => 'settle-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
            'subtotal' => $price * $qty,
        ]);
        $order->items()->create([
            'dine_bill_id' => $bill->id,
            'product_id' => $product->id,
            'qty' => $qty,
            'price' => $price,
            'unit_cost' => $buyPrice,
            'tax_type' => $taxType,
            'tax_rate' => $taxRate,
        ]);

        return [$bill, $order, $product, $session];
    }

    public function test_cash_settlement_creates_one_transaction_and_keeps_stock(): void
    {
        [$bill, $order, $product] = $this->makeBill(qty: 2, price: 10000, buyPrice: 5000);

        $result = app(DineBillSettlementService::class)
            ->settleCash($bill, $this->cashier->id, 30000);

        $this->assertSame(1, Transaction::count());
        $this->assertSame('settled', $result->bill->status);
        $this->assertNotNull($result->bill->settled_at);
        $this->assertSame(20000, $result->subtotal);
        $this->assertSame(20000, $result->grandTotal);
        $this->assertSame(30000, (int) $result->transaction->cash);
        $this->assertSame(10000, (int) $result->transaction->change);
        $this->assertSame(10000, (int) $result->transaction->profits()->sum('total'));
        $this->assertSame(DineOrder::STATUS_COMPLETED, $order->fresh()->status);
        $this->assertSame(DineSession::STATUS_CLOSED, $bill->session->fresh()->status);
        $this->assertSame(10, $product->fresh()->stock);
        $this->assertSame(10, ProductWarehouse::where('product_id', $product->id)
            ->where('warehouse_id', $this->warehouse->id)->first()->stock);
    }

    public function test_exclusive_tax_is_added_to_grand_total(): void
    {
        [$bill] = $this->makeBill(qty: 1, price: 20000, taxType: 'exclusive', taxRate: 11);

        $result = app(DineBillSettlementService::class)
            ->settleCash($bill, $this->cashier->id, 30000);

        $this->assertSame(2200, $result->taxTotal);
        $this->assertSame(22200, $result->grandTotal);
        $this->assertSame(2200, (int) $result->transaction->tax_total);
    }

    public function test_inclusive_tax_is_not_added_again_to_grand_total(): void
    {
        [$bill] = $this->makeBill(qty: 1, price: 11100, taxType: 'inclusive', taxRate: 11);

        $result = app(DineBillSettlementService::class)
            ->settleCash($bill, $this->cashier->id, 20000);

        $this->assertSame(1100, $result->taxTotal);
        $this->assertSame(11100, $result->grandTotal);
        $this->assertSame(1100, (int) $result->transaction->tax_total);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineBillSettlementTest
```

Expected: failure because the settlement service and DTOs do not exist.

- [ ] **Step 3: Create the settlement DTOs**

`app/Support/Dine/DineSettlementContext.php`:

```php
<?php

namespace App\Support\Dine;

use App\Models\Customer;
use App\Models\CustomerVoucher;

class DineSettlementContext
{
    public function __construct(
        public readonly int $userId,
        public readonly ?Customer $customer = null,
        public readonly ?CustomerVoucher $voucher = null,
        public readonly int $manualDiscount = 0,
        public readonly int $requestedRedeemPoints = 0,
        public readonly bool $isPayLater = false,
        public readonly ?string $dueDate = null,
        public readonly bool $isCashPayment = true,
        public readonly int $cashAmount = 0,
        public readonly ?string $paymentGateway = null,
        public readonly bool $useTenders = false,
        public readonly array $tenderInput = [],
        public readonly ?int $bankAccountId = null,
        public readonly ?string $note = null,
    ) {}
}
```

`app/Support/Dine/DineSettlementResult.php`:

```php
<?php

namespace App\Support\Dine;

use App\Models\DineBill;
use App\Models\Transaction;

class DineSettlementResult
{
    public function __construct(
        public readonly Transaction $transaction,
        public readonly DineBill $bill,
        public readonly int $subtotal,
        public readonly int $discountTotal,
        public readonly int $taxTotal,
        public readonly int $grandTotal,
        public readonly bool $needsDiscountApproval,
    ) {}
}
```

- [ ] **Step 4: Implement the core settlement service**

```php
<?php

namespace App\Services;

use App\Models\DineBill;
use App\Models\DineOrderItem;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Support\Dine\DineSettlementContext;
use App\Support\Dine\DineSettlementResult;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DineBillSettlementService
{
    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly TaxService $taxService,
        private readonly DineBillService $billService,
        private readonly DineSessionService $sessionService,
    ) {}

    public function settleCash(
        DineBill $bill,
        int $userId,
        int $cashAmount,
        ?string $note = null
    ): DineSettlementResult {
        return $this->settle($bill, new DineSettlementContext(
            userId: $userId,
            isCashPayment: true,
            cashAmount: $cashAmount,
            note: $note,
        ));
    }

    public function settle(DineBill $bill, DineSettlementContext $context): DineSettlementResult
    {
        return DB::transaction(function () use ($bill, $context) {
            $shift = $this->cashierShiftService->requireActiveShiftForUser(
                $context->userId,
                lockForUpdate: true,
            );
            $shift->loadMissing('warehouse.outlet');

            $bill = DineBill::query()
                ->with(['session.table.area'])
                ->lockForUpdate()
                ->findOrFail($bill->id);

            if ($bill->status !== DineBill::STATUS_OPEN) {
                throw ValidationException::withMessages([
                    'bill' => 'Bill tidak dapat dibayar pada status '.$bill->status.'.',
                ]);
            }

            $this->sessionService->assertOutletAccess(
                $bill->session->table,
                $shift->warehouse?->outlet,
            );

            $items = $bill->items()
                ->with(['product', 'modifiers'])
                ->whereNull('voided_at')
                ->lockForUpdate()
                ->get();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages([
                    'bill' => 'Bill tidak memiliki item aktif.',
                ]);
            }

            $subtotal = (int) $items->sum(fn (DineOrderItem $item) => $item->price * $item->qty);
            $tax = $this->calculateTax($items);
            $discountTotal = 0;
            $grandTotal = $subtotal + $tax['exclusive_total'];
            $cashAmount = $context->cashAmount;
            $change = max(0, $cashAmount - $grandTotal);

            if ($context->isCashPayment && $cashAmount < $grandTotal) {
                throw ValidationException::withMessages([
                    'cash' => 'Uang tunai kurang dari total belanja.',
                ]);
            }

            $transaction = Transaction::create([
                'cashier_id' => $context->userId,
                'cashier_shift_id' => $shift->id,
                'warehouse_id' => $shift->warehouse_id,
                'customer_id' => $context->customer?->id,
                'invoice' => 'TRX-'.strtoupper(Str::random(10)),
                'cash' => $cashAmount,
                'change' => $change,
                'discount' => 0,
                'grand_total' => $grandTotal,
                'payment_method' => 'cash',
                'payment_status' => 'paid',
                'order_type' => 'in_store',
                'note' => $context->note,
                'tax_rate' => $tax['rate'],
                'tax_total' => $tax['total'],
            ]);

            $this->createDetails($transaction, $items);

            $bill->update([
                'status' => DineBill::STATUS_SETTLED,
                'settled_at' => now(),
                'transaction_id' => $transaction->id,
                'customer_id' => $context->customer?->id,
                'subtotal' => $subtotal,
                'discount_total' => $discountTotal,
                'tax_total' => $tax['total'],
                'grand_total' => $grandTotal,
            ]);

            $this->billService->completeOrdersForBill($bill);
            $this->sessionService->closeIfIdle($bill->session);

            return new DineSettlementResult(
                transaction: $transaction->fresh(['customer']),
                bill: $bill->fresh(),
                subtotal: $subtotal,
                discountTotal: $discountTotal,
                taxTotal: $tax['total'],
                grandTotal: $grandTotal,
                needsDiscountApproval: false,
            );
        });
    }

    private function calculateTax($items): array
    {
        $total = 0;
        $exclusiveTotal = 0;
        $rate = 0.0;

        foreach ($items as $item) {
            $lineTotal = (int) $item->price * (int) $item->qty;
            $type = $item->tax_type ?? 'exclusive';
            $itemRate = (float) ($item->tax_rate ?? 0);
            $result = $this->taxService->calculateLineItem($lineTotal, $type, $itemRate);

            $total += $result['tax_amount'];

            if ($type !== 'inclusive') {
                $exclusiveTotal += $result['tax_amount'];
            }

            if ($itemRate > 0) {
                $rate = $itemRate;
            }
        }

        return [
            'total' => $total,
            'exclusive_total' => $exclusiveTotal,
            'rate' => $rate > 0 ? $rate : null,
        ];
    }

    private function createDetails(Transaction $transaction, $items): void
    {
        foreach ($items as $item) {
            $lineTotal = (int) $item->price * (int) $item->qty;

            $detail = $transaction->details()->create([
                'transaction_id' => $transaction->id,
                'product_id' => $item->product_id,
                'unit_id' => $item->unit_id,
                'conversion_factor' => $item->conversion_factor ?? 1,
                'qty' => (int) $item->qty,
                'base_unit_price' => (int) $item->price,
                'unit_price' => (int) $item->price,
                'price' => $lineTotal,
                'discount_total' => 0,
                'note' => $item->note,
            ]);

            $detail->modifiers()->createMany(
                $item->modifiers->map(fn ($modifier) => [
                    'modifier_id' => $modifier->modifier_id,
                    'modifier_group_id' => $modifier->modifier_group_id,
                    'group_name' => $modifier->group_name,
                    'name' => $modifier->name,
                    'price_delta' => $modifier->price_delta,
                ])->all()
            );

            $transaction->profits()->create([
                'transaction_id' => $transaction->id,
                'total' => $lineTotal - ((int) $item->unit_cost * (int) $item->qty),
            ]);
        }
    }
}
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineBillSettlementTest
```

- [ ] **Step 6: Commit**

```bash
git add app/Support/Dine/DineSettlementContext.php \
  app/Support/Dine/DineSettlementResult.php \
  app/Services/DineBillSettlementService.php \
  tests/Feature/DineIn/DineBillSettlementTest.php
git commit -m "feat(dine-in): settle bills with cash and tax snapshots"
```

---

### Task 7: Settlement Pricing and Payments

**Files**
- Modify: `app/Services/DineBillSettlementService.php`
- Modify: `tests/Feature/DineIn/DineBillSettlementTest.php`
- Create: `tests/Feature/DineIn/DineSettlementPaymentTest.php`

**Interfaces**
- Consumes: `LoyaltyService::previewCheckout()`, `LoyaltyService::finalizeTransaction()`, `TransactionTenderService::normalize()`, `TransactionTenderService::aggregateStatus()`, `PaymentGatewayManager::createPayment()`, `PaymentGatewayManager::createQrisPayment()`, `PaymentGatewayManager::createTenderPayment()`, `Receivable`, `DiscountApprovalLog`.
- Produces: `settle()` supports voucher, points, manual discount, cash, bank transfer, gateway, split tenders, pay later, and the discount-approval pending handoff. `settleCash()` remains a thin wrapper.

- [ ] **Step 1: Write the failing payment test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\BankAccount;
use App\Models\Category;
use App\Models\Customer;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Receivable;
use App\Models\Setting;
use App\Models\TransactionTender;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillSettlementService;
use App\Services\DineSessionService;
use App\Support\Dine\DineSettlementContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineSettlementPaymentTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $cashier;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Payment',
            'is_active' => true,
            'capacity' => 4,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
        BankAccount::create([
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_name' => 'Toko Test',
            'is_active' => true,
        ]);
    }

    private function makeBill(int $qty = 2, int $price = 10000): array
    {
        self::$seq++;
        $product = Product::create([
            'title' => 'Menu Pay '.self::$seq,
            'sku' => 'SKU-PAY-'.self::$seq,
            'buy_price' => 4000,
            'sell_price' => $price,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-PAY-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => 0,
            'tax_type' => 'exclusive',
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => 10]);

        $session = app(DineSessionService::class)->open($this->table, 2, null, $this->cashier->id);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
            'subtotal' => $price * $qty,
            'grand_total' => $price * $qty,
        ]);
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $session->id,
            'access_token' => 'pay-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
            'subtotal' => $price * $qty,
        ]);
        $order->items()->create([
            'dine_bill_id' => $bill->id,
            'product_id' => $product->id,
            'qty' => $qty,
            'price' => $price,
            'unit_cost' => 4000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);

        return [$bill, $order, $product];
    }

    public function test_split_tender_creates_two_tender_rows(): void
    {
        [$bill] = $this->makeBill();
        $bank = BankAccount::active()->first();

        $result = app(DineBillSettlementService::class)->settle($bill, new DineSettlementContext(
            userId: $this->cashier->id,
            isCashPayment: false,
            useTenders: true,
            tenderInput: [
                ['method' => TransactionTender::METHOD_CASH, 'amount' => 10000, 'cash_received' => 10000],
                ['method' => TransactionTender::METHOD_BANK_TRANSFER, 'amount' => 10000, 'bank_account_id' => $bank->id],
            ],
        ));

        $this->assertSame('split', $result->transaction->payment_method);
        $this->assertSame(20000, (int) $result->transaction->grand_total);
        $this->assertSame(2, $result->transaction->tenders()->count());
        $this->assertSame(10000, (int) $result->transaction->cash);
    }

    public function test_pay_later_creates_receivable(): void
    {
        [$bill] = $this->makeBill();
        $customer = Customer::create([
            'name' => 'Pelanggan Nota',
            'no_telp' => '08123456789',
        ]);

        $result = app(DineBillSettlementService::class)->settle($bill, new DineSettlementContext(
            userId: $this->cashier->id,
            customer: $customer,
            isPayLater: true,
            dueDate: now()->addWeek()->toDateString(),
            isCashPayment: false,
        ));

        $this->assertSame('pay_later', $result->transaction->payment_method);
        $this->assertSame('unpaid', $result->transaction->payment_status);
        $this->assertSame(1, Receivable::count());
        $this->assertSame($customer->id, Receivable::first()->customer_id);
    }

    public function test_manual_discount_above_threshold_puts_bill_pending_approval(): void
    {
        Setting::set('discount_approval_threshold', '1000');
        [$bill] = $this->makeBill();

        $result = app(DineBillSettlementService::class)->settle($bill, new DineSettlementContext(
            userId: $this->cashier->id,
            manualDiscount: 2000,
            isCashPayment: true,
            cashAmount: 20000,
        ));

        $this->assertTrue($result->needsDiscountApproval);
        $this->assertSame(DineBill::STATUS_PENDING_APPROVAL, $result->bill->status);
        $this->assertSame('pending_approval', $result->transaction->payment_status);
        $this->assertDatabaseHas('discount_approval_logs', [
            'transaction_id' => $result->transaction->id,
            'status' => 'pending',
        ]);
    }

    public function test_voucher_and_points_reduce_grand_total(): void
    {
        [$bill] = $this->makeBill();
        $customer = Customer::create([
            'name' => 'Member Test',
            'no_telp' => '081200000001',
            'is_loyalty_member' => true,
            'loyalty_points' => 20,
            'member_code' => 'MBR-'.uniqid(),
        ]);
        $voucher = \App\Models\CustomerVoucher::create([
            'customer_id' => $customer->id,
            'code' => 'V-'.uniqid(),
            'name' => 'Potongan 1000',
            'discount_type' => \App\Models\CustomerVoucher::TYPE_FIXED_AMOUNT,
            'discount_value' => 1000,
            'minimum_order' => 0,
            'is_active' => true,
        ]);

        $result = app(DineBillSettlementService::class)->settle($bill, new DineSettlementContext(
            userId: $this->cashier->id,
            customer: $customer,
            voucher: $voucher,
            requestedRedeemPoints: 10,
            isCashPayment: true,
            cashAmount: 20000,
        ));

        $this->assertSame(2000, $result->discountTotal);
        $this->assertSame(18000, $result->grandTotal);
        $this->assertSame(1000, (int) $result->transaction->customer_voucher_discount);
        $this->assertSame(10, (int) $result->transaction->loyalty_points_redeemed);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineSettlementPaymentTest
```

Expected: failures because the settlement service only supports cash and does not apply discounts or payment methods.

- [ ] **Step 3: Replace `DineBillSettlementService` with the full implementation**

```php
<?php

namespace App\Services;

use App\Exceptions\PaymentGatewayException;
use App\Models\DineBill;
use App\Models\DineOrderItem;
use App\Models\DiscountApprovalLog;
use App\Models\PaymentSetting;
use App\Models\Receivable;
use App\Models\Transaction;
use App\Models\TransactionTender;
use App\Services\Payments\PaymentGatewayManager;
use App\Support\Dine\DineSettlementContext;
use App\Support\Dine\DineSettlementResult;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DineBillSettlementService
{
    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly TaxService $taxService,
        private readonly LoyaltyService $loyaltyService,
        private readonly TransactionTenderService $tenderService,
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly DineBillService $billService,
        private readonly DineSessionService $sessionService,
    ) {}

    public function settleCash(
        DineBill $bill,
        int $userId,
        int $cashAmount,
        ?string $note = null
    ): DineSettlementResult {
        return $this->settle($bill, new DineSettlementContext(
            userId: $userId,
            isCashPayment: true,
            cashAmount: $cashAmount,
            note: $note,
        ));
    }

    public function settle(DineBill $bill, DineSettlementContext $context): DineSettlementResult
    {
        return DB::transaction(function () use ($bill, $context) {
            $shift = $this->cashierShiftService->requireActiveShiftForUser(
                $context->userId,
                lockForUpdate: true,
            );
            $shift->loadMissing('warehouse.outlet');
            $outlet = $shift->warehouse?->outlet;

            $bill = DineBill::query()
                ->with(['session.table.area'])
                ->lockForUpdate()
                ->findOrFail($bill->id);

            if ($bill->status !== DineBill::STATUS_OPEN) {
                throw ValidationException::withMessages([
                    'bill' => 'Bill tidak dapat dibayar pada status '.$bill->status.'.',
                ]);
            }

            $this->sessionService->assertOutletAccess($bill->session->table, $outlet);

            $items = $bill->items()
                ->with(['product', 'modifiers'])
                ->whereNull('voided_at')
                ->lockForUpdate()
                ->get();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages([
                    'bill' => 'Bill tidak memiliki item aktif.',
                ]);
            }

            $subtotal = (int) $items->sum(fn (DineOrderItem $item) => $item->price * $item->qty);
            $preview = $this->discountPreview($items, $subtotal, $context, $outlet);
            $discountTotal = (int) data_get($preview, 'summary.voucher_discount_total', 0)
                + (int) data_get($preview, 'summary.loyalty_discount_total', 0)
                + (int) data_get($preview, 'summary.manual_discount_total', 0);
            $tax = $this->calculateTax($items);
            $grandTotal = max(0, $subtotal - $discountTotal) + $tax['exclusive_total'];

            $tenders = $context->useTenders
                ? $this->tenderService->normalize($context->tenderInput, $grandTotal, allowEmpty: false, outlet: $outlet)
                : [];

            $tenderCash = (int) collect($tenders)->where('method', TransactionTender::METHOD_CASH)->sum('cash_received');
            $tenderChange = (int) collect($tenders)->sum('change');
            $paymentMethod = $context->useTenders
                ? (count($tenders) > 1 ? 'split' : $tenders[0]['method'])
                : ($context->isPayLater ? 'pay_later' : ($context->paymentGateway ?: 'cash'));
            $paymentStatus = $context->useTenders
                ? $this->tenderService->aggregateStatus($tenders)
                : ($context->isCashPayment ? 'paid' : ($context->isPayLater ? 'unpaid' : 'pending'));
            $tenderBankAccountId = $context->useTenders
                ? (collect($tenders)->firstWhere('bank_account_id', '!==', null)['bank_account_id'] ?? null)
                : ($context->paymentGateway === 'bank_transfer' ? $context->bankAccountId : null);

            if ($context->isCashPayment && $context->cashAmount < $grandTotal) {
                throw ValidationException::withMessages([
                    'cash' => 'Uang tunai kurang dari total belanja.',
                ]);
            }

            $transaction = Transaction::create([
                'cashier_id' => $context->userId,
                'cashier_shift_id' => $shift->id,
                'warehouse_id' => $shift->warehouse_id,
                'customer_id' => $context->customer?->id,
                'invoice' => 'TRX-'.strtoupper(Str::random(10)),
                'cash' => $context->useTenders ? $tenderCash : ($context->isCashPayment ? $context->cashAmount : 0),
                'change' => $context->useTenders ? $tenderChange : max(0, $context->cashAmount - $grandTotal),
                'discount' => (int) data_get($preview, 'summary.manual_discount_total', 0),
                'loyalty_points_redeemed' => (int) data_get($preview, 'summary.applied_redeem_points', 0),
                'loyalty_discount_total' => (int) data_get($preview, 'summary.loyalty_discount_total', 0),
                'customer_voucher_discount' => (int) data_get($preview, 'summary.voucher_discount_total', 0),
                'customer_voucher_code' => data_get($preview, 'voucher.code'),
                'customer_voucher_name' => data_get($preview, 'voucher.name'),
                'grand_total' => $grandTotal,
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentStatus,
                'bank_account_id' => $tenderBankAccountId,
                'order_type' => 'in_store',
                'note' => $context->note,
                'tax_rate' => $tax['rate'],
                'tax_total' => $tax['total'],
            ]);

            if ($context->useTenders) {
                $transaction->tenders()->createMany($tenders);
            }

            $this->createDetails($transaction, $items);

            if ($context->isPayLater) {
                Receivable::create([
                    'customer_id' => $context->customer?->id,
                    'transaction_id' => $transaction->id,
                    'invoice' => $transaction->invoice,
                    'total' => $grandTotal,
                    'paid' => 0,
                    'due_date' => $context->dueDate,
                    'status' => 'unpaid',
                ]);
            }

            $this->loyaltyService->finalizeTransaction($transaction, $context->customer, $preview);

            $needsApproval = $transaction->discount > 0 && $transaction->needsDiscountApproval();

            if ($needsApproval) {
                $transaction->update([
                    'discount_approval_status' => 'pending',
                    'payment_status' => 'pending_approval',
                ]);

                DiscountApprovalLog::create([
                    'transaction_id' => $transaction->id,
                    'cashier_id' => $context->userId,
                    'requested_discount' => (int) $transaction->discount,
                    'status' => 'pending',
                ]);
            }

            if (! $needsApproval) {
                $this->createGatewayPayments(
                    $transaction,
                    $context,
                    PaymentSetting::forOutlet($outlet),
                    $tenders,
                );
            }

            $bill->update([
                'status' => $needsApproval ? DineBill::STATUS_PENDING_APPROVAL : DineBill::STATUS_SETTLED,
                'settled_at' => $needsApproval ? null : now(),
                'transaction_id' => $transaction->id,
                'customer_id' => $context->customer?->id,
                'subtotal' => $subtotal,
                'discount_total' => $discountTotal,
                'tax_total' => $tax['total'],
                'grand_total' => $grandTotal,
            ]);

            if (! $needsApproval) {
                $this->billService->completeOrdersForBill($bill);
                $this->sessionService->closeIfIdle($bill->session);
            }

            return new DineSettlementResult(
                transaction: $transaction->fresh(['customer', 'tenders']),
                bill: $bill->fresh(),
                subtotal: $subtotal,
                discountTotal: $discountTotal,
                taxTotal: $tax['total'],
                grandTotal: $grandTotal,
                needsDiscountApproval: $needsApproval,
            );
        });
    }

    private function discountPreview(
        $items,
        int $subtotal,
        DineSettlementContext $context,
        ?\App\Models\Outlet $outlet
    ): array {
        if (
            ! $context->customer
            && ! $context->voucher
            && $context->manualDiscount === 0
            && $context->requestedRedeemPoints === 0
        ) {
            return [
                'summary' => [
                    'voucher_discount_total' => 0,
                    'loyalty_discount_total' => 0,
                    'manual_discount_total' => 0,
                    'applied_redeem_points' => 0,
                ],
                'voucher' => null,
            ];
        }

        $pricingPreview = [
            'items' => $items->map(fn (DineOrderItem $item) => [
                'product_id' => $item->product_id,
                'qty' => (int) $item->qty,
                'base_unit_price' => (int) $item->price,
                'effective_unit_price' => (int) $item->price,
                'line_total' => (int) $item->price * (int) $item->qty,
            ])->all(),
            'summary' => [
                'base_subtotal' => $subtotal,
                'promo_discount_total' => 0,
                'subtotal_after_promo' => $subtotal,
            ],
        ];

        return $this->loyaltyService->previewCheckout(
            $pricingPreview,
            $context->customer,
            [
                'manual_discount' => $context->manualDiscount,
                'shipping_cost' => 0,
                'redeem_points' => $context->requestedRedeemPoints,
                'voucher' => $context->voucher,
            ],
            null,
            $outlet,
        );
    }

    private function calculateTax($items): array
    {
        $total = 0;
        $exclusiveTotal = 0;
        $rate = 0.0;

        foreach ($items as $item) {
            $lineTotal = (int) $item->price * (int) $item->qty;
            $type = $item->tax_type ?? 'exclusive';
            $itemRate = (float) ($item->tax_rate ?? 0);
            $result = $this->taxService->calculateLineItem($lineTotal, $type, $itemRate);

            $total += $result['tax_amount'];

            if ($type !== 'inclusive') {
                $exclusiveTotal += $result['tax_amount'];
            }

            if ($itemRate > 0) {
                $rate = $itemRate;
            }
        }

        return [
            'total' => $total,
            'exclusive_total' => $exclusiveTotal,
            'rate' => $rate > 0 ? $rate : null,
        ];
    }

    private function createDetails(Transaction $transaction, $items): void
    {
        foreach ($items as $item) {
            $lineTotal = (int) $item->price * (int) $item->qty;

            $detail = $transaction->details()->create([
                'transaction_id' => $transaction->id,
                'product_id' => $item->product_id,
                'unit_id' => $item->unit_id,
                'conversion_factor' => $item->conversion_factor ?? 1,
                'qty' => (int) $item->qty,
                'base_unit_price' => (int) $item->price,
                'unit_price' => (int) $item->price,
                'price' => $lineTotal,
                'discount_total' => 0,
                'note' => $item->note,
            ]);

            $detail->modifiers()->createMany(
                $item->modifiers->map(fn ($modifier) => [
                    'modifier_id' => $modifier->modifier_id,
                    'modifier_group_id' => $modifier->modifier_group_id,
                    'group_name' => $modifier->group_name,
                    'name' => $modifier->name,
                    'price_delta' => $modifier->price_delta,
                ])->all()
            );

            $transaction->profits()->create([
                'transaction_id' => $transaction->id,
                'total' => $lineTotal - ((int) $item->unit_cost * (int) $item->qty),
            ]);
        }
    }

    private function createGatewayPayments(
        Transaction $transaction,
        DineSettlementContext $context,
        ?PaymentSetting $setting,
        array $tenders
    ): void {
        if ($context->isPayLater) {
            return;
        }

        try {
            if ($context->useTenders) {
                $gatewayTenders = $transaction->tenders()
                    ->whereIn('method', [
                        TransactionTender::METHOD_MIDTRANS,
                        TransactionTender::METHOD_XENDIT,
                        TransactionTender::METHOD_QRIS,
                    ])
                    ->where('payment_status', TransactionTender::STATUS_PENDING)
                    ->get();

                foreach ($gatewayTenders as $tender) {
                    $response = $this->paymentGatewayManager->createTenderPayment(
                        $transaction,
                        $tender,
                        $setting ?? PaymentSetting::forOutlet(null),
                    );

                    $tender->update([
                        'payment_reference' => $response['reference'] ?? null,
                        'payment_url' => $response['payment_url'] ?? null,
                        'qr_string' => $response['qr_string'] ?? null,
                    ]);
                }

                if ($gatewayTenders->count() === 1) {
                    $transaction->update(
                        $gatewayTenders->first()->only(['payment_reference', 'payment_url', 'qr_string'])
                    );
                }

                return;
            }

            if (! $context->paymentGateway) {
                return;
            }

            if (! $setting) {
                throw ValidationException::withMessages([
                    'payment_gateway' => 'Gateway pembayaran belum dikonfigurasi.',
                ]);
            }

            $ready = $context->paymentGateway === 'qris'
                ? $setting->isGatewayReady(PaymentSetting::GATEWAY_MIDTRANS)
                    || $setting->isGatewayReady(PaymentSetting::GATEWAY_XENDIT)
                : $setting->isGatewayReady($context->paymentGateway);

            if (! $ready) {
                throw ValidationException::withMessages([
                    'payment_gateway' => 'Gateway pembayaran belum dikonfigurasi.',
                ]);
            }

            $response = $context->paymentGateway === 'qris'
                ? $this->paymentGatewayManager->createQrisPayment($transaction, $setting)
                : $this->paymentGatewayManager->createPayment($transaction, $context->paymentGateway, $setting);

            $transaction->update([
                'payment_reference' => $response['reference'] ?? null,
                'payment_url' => $response['payment_url'] ?? null,
                'qr_string' => $response['qr_string'] ?? null,
            ]);
        } catch (PaymentGatewayException $exception) {
            throw ValidationException::withMessages([
                'payment_gateway' => $exception->getMessage(),
            ]);
        }
    }
}
```

- [ ] **Step 4: Run the payment tests to verify they pass**

```bash
rtk php artisan test --filter=DineSettlementPaymentTest
rtk php artisan test --filter=DineBillSettlementTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Services/DineBillSettlementService.php \
  tests/Feature/DineIn/DineBillSettlementTest.php \
  tests/Feature/DineIn/DineSettlementPaymentTest.php
git commit -m "feat(dine-in): settle bills with discounts, tenders, and pay later"
```

---

### Task 8: Discount Approval Bill Side Effects

**Files**
- Modify: `app/Http/Controllers/Apps/DiscountApprovalController.php`
- Test: `tests/Feature/DineIn/DineDiscountApprovalTest.php`

**Interfaces**
- Consumes: `DineBill`, `DineBillService::completeOrdersForBill()`, `DineBillService::recomputeTotals()`, `DineSessionService::closeIfIdle()`.
- Produces: approve moves the linked bill to `settled`, completes orders, and closes the session when idle; deny returns the bill to `open`, clears `transaction_id`, clears discount/tax/grand totals, and recomputes from items.

- [ ] **Step 1: Write the failing approval test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillService;
use App\Services\DineBillSettlementService;
use App\Services\DineSessionService;
use App\Support\Dine\DineSettlementContext;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class DineDiscountApprovalTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $admin;

    private User $cashier;

    private Warehouse $warehouse;

    private Category $category;

    private DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $this->category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Approval',
            'is_active' => true,
            'capacity' => 4,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
        Setting::set('discount_approval_threshold', '1000');
    }

    private function pendingBill(): array
    {
        self::$seq++;
        $product = Product::create([
            'title' => 'Menu Approval '.self::$seq,
            'sku' => 'SKU-APR-'.self::$seq,
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-APR-'.self::$seq,
            'description' => 'Produk test',
            'tax_rate' => 0,
            'tax_type' => 'exclusive',
            'category_id' => $this->category->id,
        ]);
        $product->warehouses()->attach($this->warehouse->id, ['stock' => 10]);

        $session = app(DineSessionService::class)->open($this->table, 2, null, $this->cashier->id);
        $bill = DineBill::create([
            'dine_session_id' => $session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
            'subtotal' => 20000,
            'grand_total' => 20000,
        ]);
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $session->id,
            'access_token' => 'apr-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
            'subtotal' => 20000,
        ]);
        $order->items()->create([
            'dine_bill_id' => $bill->id,
            'product_id' => $product->id,
            'qty' => 2,
            'price' => 10000,
            'unit_cost' => 4000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);

        $result = app(DineBillSettlementService::class)->settle($bill, new DineSettlementContext(
            userId: $this->cashier->id,
            manualDiscount: 2000,
            isCashPayment: true,
            cashAmount: 20000,
        ));

        return [$bill, $order, $result];
    }

    public function test_approve_settles_bill_and_closes_session(): void
    {
        [$bill, $order, $result] = $this->pendingBill();

        $this->actingAs($this->admin)
            ->post(route('discount-approvals.approve', $result->transaction))
            ->assertSessionHasNoErrors();

        $this->assertSame(DineBill::STATUS_SETTLED, $bill->fresh()->status);
        $this->assertNotNull($bill->fresh()->settled_at);
        $this->assertSame(DineOrder::STATUS_COMPLETED, $order->fresh()->status);
        $this->assertSame(DineSession::STATUS_CLOSED, $bill->session->fresh()->status);
    }

    public function test_deny_reopens_bill_and_clears_transaction_link(): void
    {
        [$bill, $order, $result] = $this->pendingBill();

        $this->actingAs($this->admin)
            ->post(route('discount-approvals.deny', $result->transaction), ['notes' => 'Terlalu besar'])
            ->assertSessionHasNoErrors();

        $bill = $bill->fresh();
        $this->assertSame(DineBill::STATUS_OPEN, $bill->status);
        $this->assertNull($bill->transaction_id);
        $this->assertNull($bill->settled_at);
        $this->assertSame(0, (int) $bill->discount_total);
        $this->assertSame(20000, (int) $bill->subtotal);
        $this->assertSame(20000, (int) $bill->grand_total);
        $this->assertSame(DineOrder::STATUS_ACCEPTED, $order->fresh()->status);
    }

    public function test_split_and_void_reject_pending_approval_bill(): void
    {
        [$bill, $order] = $this->pendingBill();
        $item = $order->items()->first();
        $service = app(DineBillService::class);

        try {
            $service->split($bill, [$item->id], $this->cashier->id);
            $this->fail('Expected ValidationException for split on pending approval bill.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('bill', $exception->errors());
        }

        try {
            $service->voidItem($bill, $item, 'Salah', $this->cashier->id, $this->warehouse->id);
            $this->fail('Expected ValidationException for void on pending approval bill.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('bill', $exception->errors());
        }
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=DineDiscountApprovalTest
```

Expected: failure because approval does not update the linked bill.

- [ ] **Step 3: Update `DiscountApprovalController`**

Add imports and constructor dependencies:

```php
use App\Models\DineBill;
use App\Services\DineBillService;
use App\Services\DineSessionService;

class DiscountApprovalController extends Controller
{
    public function __construct(
        protected readonly AuditLogService $auditLogService,
        protected readonly OutletAccessService $outletAccessService,
        protected readonly DineBillService $billService,
        protected readonly DineSessionService $sessionService,
    ) {}
```

Replace `logAndUpdate()` with:

```php
    protected function logAndUpdate(Transaction $transaction, string $status, ?string $notes = null): void
    {
        $bill = DineBill::where('transaction_id', $transaction->id)->first();

        \DB::transaction(function () use ($transaction, $status, $notes, $bill) {
            $paymentStatus = match ($transaction->payment_method) {
                'cash' => 'paid',
                'pay_later' => 'unpaid',
                default => 'pending',
            };

            $updates = [
                'discount_approval_status' => $status,
                'discount_approved_by' => auth()->id(),
                'discount_approved_at' => now(),
            ];

            $deniedDiscount = (int) $transaction->discount;

            if ($status === 'denied') {
                $updates['discount'] = 0;
                $updates['payment_status'] = 'unpaid';
            } else {
                $updates['payment_status'] = $paymentStatus;
            }

            $transaction->update($updates);

            if ($status === 'denied' && $deniedDiscount > 0) {
                $transaction->increment('grand_total', $deniedDiscount);
            }

            DiscountApprovalLog::where('transaction_id', $transaction->id)
                ->where('status', 'pending')
                ->update([
                    'status' => $status,
                    'responded_by' => auth()->id(),
                    'responded_at' => now(),
                    'notes' => $notes,
                ]);

            if (! $bill) {
                return;
            }

            if ($status === 'approved') {
                $bill->update([
                    'status' => DineBill::STATUS_SETTLED,
                    'settled_at' => now(),
                ]);
                $this->billService->completeOrdersForBill($bill->fresh());
                $this->sessionService->closeIfIdle($bill->session);
            } else {
                $bill->update([
                    'status' => DineBill::STATUS_OPEN,
                    'settled_at' => null,
                    'transaction_id' => null,
                    'discount_total' => 0,
                    'tax_total' => 0,
                    'grand_total' => 0,
                ]);
                $this->billService->recomputeTotals($bill->fresh());
            }
        });

        $this->auditLogService->log(
            event: 'discount_approval.'.$status,
            module: 'transactions',
            auditable: $transaction,
            description: "Diskon transaksi {$transaction->invoice} di".($status === 'approved' ? 'setujui' : 'tolak'),
            after: ['discount_approval_status' => $status],
        );
    }
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
rtk php artisan test --filter=DineDiscountApprovalTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Http/Controllers/Apps/DiscountApprovalController.php \
  tests/Feature/DineIn/DineDiscountApprovalTest.php
git commit -m "feat(dine-in): sync discount approval with bills"
```

---

### Task 9: Controllers, Routes, Permissions

**Files**
- Create: `app/Http/Controllers/Apps/DineSessionController.php`, `app/Http/Controllers/Apps/DineBillController.php`
- Modify: `app/Http/Controllers/Apps/DineTableController.php`, `app/Http/Controllers/Api/V1/DineTableController.php`, `app/Http/Controllers/DineOrderController.php`
- Modify: `routes/web.php`, `database/seeders/PermissionSeeder.php`, `database/seeders/RoleSeeder.php`
- Test: `tests/Feature/DineIn/DineSessionRoutesTest.php`, `tests/Feature/DineIn/DineBillRoutesTest.php`

**Interfaces**
- Consumes: `DineSessionService`, `DineBillService`, `DineStaffOrderService`, `DineBillSettlementService`, `OutletAccessService`.
- Produces: route names `dine-sessions.store|close|move|merge`, `dine-bills.submit-cart|void-item|split|settle`; permissions `dine-bills-access`, `dine-bills-process`; `dine-tables.index` props `occupancy`, `sessions`, `customers`, `paymentGateways`, `defaultPaymentGateway`, `bankAccounts`.

- [ ] **Step 1: Write the failing route tests**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineSessionRoutesTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->admin = User::where('email', 'arya@gmail.com')->first();
        $this->admin->markEmailAsVerified();
        Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Route',
            'is_active' => true,
            'capacity' => 4,
        ]);
    }

    public function test_open_and_close_session_routes(): void
    {
        $this->actingAs($this->admin)
            ->post(route('dine-sessions.store', $this->table), ['guest_count' => 2])
            ->assertSessionHasNoErrors();

        $session = DineSession::firstOrFail();

        $this->actingAs($this->admin)
            ->post(route('dine-sessions.close', $session))
            ->assertSessionHasNoErrors();

        $this->assertSame(DineSession::STATUS_CLOSED, $session->fresh()->status);
    }

    public function test_move_and_merge_routes(): void
    {
        $target = DiningTable::create([
            'name' => 'Meja Tujuan',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $other = DiningTable::create([
            'name' => 'Meja Lain',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $service = app(DineSessionService::class);
        $session = $service->open($this->table, 2, null, $this->admin->id);
        $targetSession = $service->open($other, 2, null, $this->admin->id);

        $this->actingAs($this->admin)
            ->post(route('dine-sessions.move', $session), ['dine_table_id' => $target->id])
            ->assertSessionHasNoErrors();

        $this->assertSame($target->id, $session->fresh()->dine_table_id);

        $this->actingAs($this->admin)
            ->post(route('dine-sessions.merge', $session), ['target_session_id' => $targetSession->id])
            ->assertSessionHasNoErrors();

        $this->assertSame(DineSession::STATUS_CLOSED, $session->fresh()->status);
    }

    public function test_user_without_permission_gets_403(): void
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $this->actingAs($user)
            ->post(route('dine-sessions.store', $this->table), [])
            ->assertForbidden();
    }

    public function test_delete_table_with_open_session_is_blocked(): void
    {
        app(DineSessionService::class)->open($this->table, 2, null, $this->admin->id);

        $this->actingAs($this->admin)
            ->delete(route('dine-tables.destroy', $this->table))
            ->assertSessionHas('error');

        $this->assertDatabaseHas('dine_tables', ['id' => $this->table->id]);
    }
}
```

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillService;
use App\Services\DineSessionService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DineBillRoutesTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;

    private Warehouse $warehouse;

    private DiningTable $table;

    private DineSession $session;

    private DineBill $bill;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->first();
        $this->cashier->markEmailAsVerified();
        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $this->table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Bill Route',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $this->session = app(DineSessionService::class)->open($this->table, 2, null, $this->cashier->id);
        $this->bill = DineBill::create([
            'dine_session_id' => $this->session->id,
            'sequence' => 1,
            'status' => DineBill::STATUS_OPEN,
        ]);
        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );
        Product::create([
            'title' => 'Produk Bill Route',
            'sku' => 'SKU-ROUTE-'.uniqid(),
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-ROUTE-'.uniqid(),
            'description' => 'Produk test',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
    }

    public function test_split_and_settle_routes(): void
    {
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'dine_session_id' => $this->session->id,
            'access_token' => 'route-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_STAFF,
            'subtotal' => 20000,
        ]);
        $item = $order->items()->create([
            'dine_bill_id' => $this->bill->id,
            'product_id' => Product::first()->id,
            'qty' => 2,
            'price' => 10000,
            'unit_cost' => 4000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);

        $this->actingAs($this->cashier)
            ->post(route('dine-bills.split', $this->bill), ['item_ids' => [$item->id]])
            ->assertSessionHasNoErrors();

        $newBill = DineBill::where('id', '!=', $this->bill->id)->firstOrFail();

        $this->actingAs($this->cashier)
            ->post(route('dine-bills.settle', $newBill), [
                'cash' => 20000,
                'discount' => 0,
                'redeem_points' => 0,
                'pay_later' => false,
            ])
            ->assertRedirect(route('transactions.print', \App\Models\Transaction::firstOrFail()->invoice));
    }

    public function test_submit_cart_and_void_item_routes(): void
    {
        \App\Models\Cart::create([
            'cashier_id' => $this->cashier->id,
            'warehouse_id' => $this->warehouse->id,
            'product_id' => Product::first()->id,
            'qty' => 1,
            'price' => 10000,
            'conversion_factor' => 1,
        ]);

        $this->actingAs($this->cashier)
            ->post(route('dine-bills.submit-cart', $this->bill))
            ->assertSessionHasNoErrors();

        $item = $this->bill->items()->firstOrFail();

        $this->actingAs($this->cashier)
            ->delete(route('dine-bills.void-item', [$this->bill, $item]), ['reason' => 'Salah input'])
            ->assertSessionHasNoErrors();

        $this->assertNotNull($item->fresh()->voided_at);
    }

    public function test_user_without_process_permission_gets_403(): void
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();

        $this->actingAs($user)
            ->post(route('dine-bills.split', $this->bill), ['item_ids' => [1]])
            ->assertForbidden();
    }
}
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
rtk php artisan test --filter=DineSessionRoutesTest
rtk php artisan test --filter=DineBillRoutesTest
```

Expected: failures because the routes, controllers, and permissions do not exist.

- [ ] **Step 3: Add permissions and role grants**

In `database/seeders/PermissionSeeder.php`, after the `dine-orders-process` line:

```php
        $create('dine-bills-access');
        $create('dine-bills-process');
```

In `database/seeders/RoleSeeder.php`, add after `dine-orders-access`:

```php
        $this->createRoleWithPermissions('dine-bills-access', '%dine-bills%');
```

Add to the cashier permission list:

```php
            'dine-tables-access',
            'dine-bills-access',
            'dine-bills-process',
```

- [ ] **Step 3b: Attach the open session at public QR submission**

In `app/Http/Controllers/DineOrderController.php`, add the import:

```php
use App\Models\DineSession;
```

In `store()`, replace the `DineOrder::create([...])` call with:

```php
        $sessionId = DineSession::query()
            ->where('dine_table_id', $table->id)
            ->where('status', DineSession::STATUS_OPEN)
            ->value('id');

        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'dine_session_id' => $sessionId,
            'access_token' => (string) Str::uuid(),
            'status' => DineOrder::STATUS_SUBMITTED,
            'source' => DineOrder::SOURCE_QR,
            'submitted_at' => now(),
            'payment_option' => $validated['payment_option'],
            'notes' => $validated['notes'] ?? null,
            'subtotal' => $subtotal,
            'item_count' => $items->sum('qty'),
            'cashier_id' => null,
        ]);
```

- [ ] **Step 4: Create `DineSessionController`**

```php
<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\DineBill;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Services\DineBillService;
use App\Services\DineSessionService;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;

class DineSessionController extends Controller
{
    public function __construct(
        protected readonly DineSessionService $sessions,
        protected readonly DineBillService $bills,
        protected readonly OutletAccessService $outletAccess,
    ) {}

    public function open(Request $request, DiningTable $dineTable)
    {
        $this->ensureTableOutlet($request, $dineTable);
        $validated = $request->validate([
            'guest_count' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $session = $this->sessions->open(
            $dineTable,
            $validated['guest_count'] ?? null,
            $validated['notes'] ?? null,
            $request->user()->id,
        );
        $this->bills->createNextBill($session, $request->user()->id);

        return back()->with('success', 'Meja berhasil dibuka.');
    }

    public function close(Request $request, DineSession $dineSession)
    {
        $this->ensureSessionOutlet($request, $dineSession);

        foreach ($dineSession->bills()->where('status', DineBill::STATUS_OPEN)->get() as $bill) {
            $this->bills->voidIfEmpty($bill);
        }

        $this->sessions->close($dineSession);

        return back()->with('success', 'Sesi meja ditutup.');
    }

    public function move(Request $request, DineSession $dineSession)
    {
        $this->ensureSessionOutlet($request, $dineSession);
        $validated = $request->validate([
            'dine_table_id' => ['required', 'integer', 'exists:dine_tables,id'],
        ]);
        $target = DiningTable::findOrFail($validated['dine_table_id']);
        $this->ensureTableOutlet($request, $target);
        $this->sessions->move($dineSession, $target);

        return back()->with('success', 'Sesi dipindahkan ke meja tujuan.');
    }

    public function merge(Request $request, DineSession $dineSession)
    {
        $this->ensureSessionOutlet($request, $dineSession);
        $validated = $request->validate([
            'target_session_id' => ['required', 'integer', 'exists:dine_sessions,id'],
        ]);
        $target = DineSession::findOrFail($validated['target_session_id']);
        $this->ensureSessionOutlet($request, $target);
        $this->sessions->merge($dineSession, $target, $request->user()->id);

        return back()->with('success', 'Sesi berhasil digabung.');
    }

    protected function ensureTableOutlet(Request $request, DiningTable $table): void
    {
        $outlet = $this->outletAccess->activeOutlet($request);
        $outletId = $table->area?->outlet_id;

        abort_if($outletId !== null && $outlet && (int) $outletId !== (int) $outlet->id, 404);
    }

    protected function ensureSessionOutlet(Request $request, DineSession $session): void
    {
        $session->loadMissing('table.area');
        $this->ensureTableOutlet($request, $session->table);
    }
}
```

- [ ] **Step 5: Create `DineBillController`**

```php
<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\DineBill;
use App\Models\DineOrderItem;
use App\Services\DineBillService;
use App\Services\DineBillSettlementService;
use App\Services\DineStaffOrderService;
use App\Services\OutletAccessService;
use App\Support\Dine\DineSettlementContext;
use Illuminate\Http\Request;

class DineBillController extends Controller
{
    public function __construct(
        protected readonly DineStaffOrderService $staffOrders,
        protected readonly DineBillService $bills,
        protected readonly DineBillSettlementService $settlements,
        protected readonly OutletAccessService $outletAccess,
    ) {}

    public function submitCart(Request $request, DineBill $dineBill)
    {
        $this->ensureBillOutlet($request, $dineBill);
        $this->staffOrders->submit($request->user()->id, $dineBill);

        return redirect()
            ->route('dine-tables.index')
            ->with('success', 'Pesanan dikirim ke meja.');
    }

    public function voidItem(Request $request, DineBill $dineBill, DineOrderItem $dineOrderItem)
    {
        $this->ensureBillOutlet($request, $dineBill);
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $shift = $request->user()->cashierShifts()->open()->latest('opened_at')->first();

        if (! $shift) {
            return back()->with('error', 'Shift kasir belum dibuka.');
        }

        $this->bills->voidItem(
            $dineBill,
            $dineOrderItem,
            $validated['reason'],
            $request->user()->id,
            $shift->warehouse_id,
        );

        return back()->with('success', 'Item berhasil di-void.');
    }

    public function split(Request $request, DineBill $dineBill)
    {
        $this->ensureBillOutlet($request, $dineBill);
        $validated = $request->validate([
            'item_ids' => ['required', 'array', 'min:1'],
            'item_ids.*' => ['integer'],
        ]);

        $this->bills->split($dineBill, $validated['item_ids'], $request->user()->id);

        return back()->with('success', 'Bill berhasil dipisah.');
    }

    public function settle(Request $request, DineBill $dineBill)
    {
        $this->ensureBillOutlet($request, $dineBill);
        $validated = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customer_voucher_id' => ['nullable', 'integer', 'exists:customer_vouchers,id'],
            'discount' => ['nullable', 'integer', 'min:0'],
            'redeem_points' => ['nullable', 'integer', 'min:0'],
            'pay_later' => ['boolean'],
            'due_date' => ['nullable', 'date'],
            'cash' => ['nullable', 'integer', 'min:0'],
            'payment_gateway' => ['nullable', 'string', 'max:30'],
            'bank_account_id' => ['nullable', 'integer', 'exists:bank_accounts,id'],
            'tenders' => ['nullable', 'array', 'max:2'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $isPayLater = $request->boolean('pay_later');

        if ($isPayLater && empty($validated['customer_id'])) {
            return back()->with('error', 'Nota barang memerlukan pelanggan.');
        }

        if ($isPayLater && empty($validated['due_date'])) {
            return back()->with('error', 'Tanggal jatuh tempo wajib diisi untuk nota barang.');
        }

        $tenders = is_array($validated['tenders'] ?? null) ? $validated['tenders'] : [];
        $useTenders = ! $isPayLater && $tenders !== [];
        $gateway = $isPayLater ? null : ($validated['payment_gateway'] ?? null);
        $isCash = empty($gateway) && ! $isPayLater && ! $useTenders;

        $context = new DineSettlementContext(
            userId: $request->user()->id,
            customer: ! empty($validated['customer_id']) ? Customer::find($validated['customer_id']) : null,
            voucher: ! empty($validated['customer_voucher_id'])
                ? CustomerVoucher::find($validated['customer_voucher_id'])
                : null,
            manualDiscount: max(0, (int) ($validated['discount'] ?? 0)),
            requestedRedeemPoints: max(0, (int) ($validated['redeem_points'] ?? 0)),
            isPayLater: $isPayLater,
            dueDate: $validated['due_date'] ?? null,
            isCashPayment: $isCash,
            cashAmount: $isCash ? max(0, (int) ($validated['cash'] ?? 0)) : 0,
            paymentGateway: $gateway,
            useTenders: $useTenders,
            tenderInput: $tenders,
            bankAccountId: $validated['bank_account_id'] ?? null,
            note: $validated['note'] ?? null,
        );

        $result = $this->settlements->settle($dineBill, $context);

        if ($result->needsDiscountApproval) {
            return back()->with('info', 'Bill menunggu approval supervisor.');
        }

        return redirect()
            ->route('transactions.print', $result->transaction->invoice)
            ->with('success', 'Bill berhasil dibayar.');
    }

    protected function ensureBillOutlet(Request $request, DineBill $bill): void
    {
        $bill->loadMissing('session.table.area');
        $outlet = $this->outletAccess->activeOutlet($request);
        $outletId = $bill->session?->table?->area?->outlet_id;

        abort_if($outletId !== null && $outlet && (int) $outletId !== (int) $outlet->id, 404);
    }
}
```

- [ ] **Step 6: Update `DineTableController@index` and delete guard**

Replace `index()` with:

```php
    public function index(Request $request)
    {
        $outlet = $this->outletAccess->activeOutlet($request);
        $query = DiningTable::with('area')->whereHas('area', function ($query) use ($outlet) {
            $query->whereNull('outlet_id');
            if ($outlet) {
                $query->orWhere('outlet_id', $outlet->id);
            }
        });

        if ($request->filled('area_id')) {
            $query->where('dine_area_id', $request->area_id);
        }

        if ($request->input('is_active') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->input('is_active') === 'inactive') {
            $query->where('is_active', false);
        }

        if ($request->input('occupancy') === 'available') {
            $query->whereDoesntHave('sessions', fn ($session) => $session->where('status', DineSession::STATUS_OPEN));
        } elseif ($request->input('occupancy') === 'occupied') {
            $query->whereHas('sessions', fn ($session) => $session->where('status', DineSession::STATUS_OPEN));
        }

        $tables = $query->orderBy('dine_area_id')->orderBy('sort_order')->get();
        $occupancy = $this->sessions->occupancyForTables($tables);

        $tables->each(function (DiningTable $table) use ($occupancy) {
            $table->setAttribute('occupancy', $occupancy[$table->id] ?? null);
        });

        $sessions = DineSession::with([
            'table:id,name',
            'bills.items.product:id,title',
            'bills.items.modifiers',
            'bills.items.voidedBy:id,name',
        ])
            ->whereIn('dine_table_id', $tables->pluck('id'))
            ->where('status', DineSession::STATUS_OPEN)
            ->get();

        $areas = DineArea::whereNull('outlet_id')
            ->when($outlet, fn ($query) => $query->orWhere('outlet_id', $outlet->id))
            ->orderBy('sort_order')
            ->get();

        $paymentSetting = \App\Models\PaymentSetting::forOutlet($outlet);

        return Inertia::render('Dashboard/DineIn/Tables/Index', [
            'tables' => $tables,
            'areas' => $areas,
            'sessions' => $sessions,
            'customers' => \App\Models\Customer::with([
                'vouchers' => fn ($query) => $query->where('is_active', true)->where('is_used', false),
            ])->orderBy('name')->get(),
            'paymentGateways' => $paymentSetting?->enabledGateways($outlet) ?? [],
            'defaultPaymentGateway' => $paymentSetting?->default_gateway ?? 'cash',
            'bankAccounts' => \App\Models\BankAccount::active()->forOutlet($outlet)->ordered()->get(),
            'filters' => [
                'area_id' => $request->area_id,
                'is_active' => $request->input('is_active', 'all'),
                'occupancy' => $request->input('occupancy', 'all'),
            ],
        ]);
    }
```

Add imports and constructor dependency:

```php
use App\Models\DineSession;
use App\Models\PaymentSetting;
use App\Services\DineSessionService;

    public function __construct(
        protected readonly OutletAccessService $outletAccess,
        protected readonly DineSessionService $sessions,
    ) {}
```

Replace `destroy()` with:

```php
    public function destroy(DiningTable $dineTable)
    {
        abort_unless($this->ownsTable($dineTable, request()), 404);

        if ($dineTable->sessions()->exists()) {
            return back()->with('error', 'Meja memiliki riwayat sesi dan tidak dapat dihapus.');
        }

        $dineTable->delete();

        return back()->with('success', 'Meja berhasil dihapus.');
    }
```

The API `DineTableController` extends the Apps controller and inherits `destroyTable()`? It overrides `destroyTable()`, so add the guard there too:

```php
    public function destroyTable(Request $request, DiningTable $dineTable): JsonResponse
    {
        abort_unless($this->ownsTable($dineTable, $request), 404);

        if ($dineTable->sessions()->exists()) {
            return response()->json(['message' => 'Meja memiliki riwayat sesi dan tidak dapat dihapus.'], 422);
        }

        $dineTable->delete();

        return $this->noContent();
    }
```

- [ ] **Step 7: Add routes**

Inside the authenticated dashboard group in `routes/web.php`, after the dine-orders routes:

```php
    // dine-in sessions & bills
    Route::post('/dine-tables/{dineTable}/sessions', [App\Http\Controllers\Apps\DineSessionController::class, 'open'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.store');
    Route::post('/dine-sessions/{dineSession}/close', [App\Http\Controllers\Apps\DineSessionController::class, 'close'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.close');
    Route::post('/dine-sessions/{dineSession}/move', [App\Http\Controllers\Apps\DineSessionController::class, 'move'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.move');
    Route::post('/dine-sessions/{dineSession}/merge', [App\Http\Controllers\Apps\DineSessionController::class, 'merge'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-sessions.merge');

    Route::post('/dine-bills/{dineBill}/submit-cart', [App\Http\Controllers\Apps\DineBillController::class, 'submitCart'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.submit-cart');
    Route::delete('/dine-bills/{dineBill}/items/{dineOrderItem}', [App\Http\Controllers\Apps\DineBillController::class, 'voidItem'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.void-item');
    Route::post('/dine-bills/{dineBill}/split', [App\Http\Controllers\Apps\DineBillController::class, 'split'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.split');
    Route::post('/dine-bills/{dineBill}/settle', [App\Http\Controllers\Apps\DineBillController::class, 'settle'])
        ->middleware('permission:dine-bills-process')
        ->name('dine-bills.settle');
```

- [ ] **Step 8: Run the tests to verify they pass**

```bash
rtk php artisan test --filter=DineSessionRoutesTest
rtk php artisan test --filter=DineBillRoutesTest
```

- [ ] **Step 9: Commit**

```bash
git add app/Http/Controllers/Apps/DineSessionController.php \
  app/Http/Controllers/Apps/DineBillController.php \
  app/Http/Controllers/Apps/DineTableController.php \
  app/Http/Controllers/Api/V1/DineTableController.php \
  app/Http/Controllers/DineOrderController.php \
  routes/web.php database/seeders/PermissionSeeder.php database/seeders/RoleSeeder.php \
  tests/Feature/DineIn/DineSessionRoutesTest.php \
  tests/Feature/DineIn/DineBillRoutesTest.php
git commit -m "feat(dine-in): add session and bill routes with permissions"
```

---

### Task 10: Floor Plan UI

**Files**
- Create: `resources/js/Components/DineIn/OpenTableModal.jsx`
- Create: `resources/js/Components/DineIn/BillDrawer.jsx` (initial shell)
- Modify: `resources/js/Pages/Dashboard/DineIn/Tables/Index.jsx`

**Interfaces**
- Consumes: `tables[].occupancy`, `sessions` props, `route('dine-sessions.store')`.
- Produces: status filter (`occupancy`), occupied styling, open-table modal, drawer selection.

- [ ] **Step 1: Create `OpenTableModal.jsx`**

```jsx
import React from "react";
import { useForm } from "@inertiajs/react";
import Modal from "@/Components/Dashboard/Modal";
import Input from "@/Components/Dashboard/Input";
import Button from "@/Components/Dashboard/Button";

export default function OpenTableModal({ show, table, onClose, onSuccess }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        guest_count: 2,
        notes: "",
    });

    const submit = (event) => {
        event.preventDefault();
        post(route("dine-sessions.store", table.id), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onSuccess?.();
            },
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={table ? `Buka Meja ${table.name}` : "Buka Meja"}
            maxWidth="md"
        >
            <form onSubmit={submit} className="space-y-4">
                <Input
                    label="Jumlah Tamu"
                    type="number"
                    min="1"
                    value={data.guest_count}
                    onChange={(e) => setData("guest_count", parseInt(e.target.value) || 1)}
                    errors={errors.guest_count}
                />
                <Input
                    label="Catatan"
                    value={data.notes}
                    onChange={(e) => setData("notes", e.target.value)}
                    errors={errors.notes}
                    placeholder="Opsional"
                />
                <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" label="Batal" onClick={onClose} />
                    <Button
                        type="submit"
                        label="Buka Meja"
                        disabled={processing}
                        className="bg-primary-500 hover:bg-primary-600 text-white"
                    />
                </div>
            </form>
        </Modal>
    );
}
```

- [ ] **Step 2: Create the initial `BillDrawer.jsx` shell**

```jsx
import React from "react";
import { IconX } from "@tabler/icons-react";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

const durationFor = (openedAt) => {
    if (!openedAt) return "-";
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(openedAt).getTime()) / 60000));
    return `${Math.floor(minutes / 60)}j ${minutes % 60}m`;
};

export default function BillDrawer({ session, selectedBillId, onSelectBill, onClose }) {
    if (!session) return null;

    const bills = session.bills ?? [];
    const activeBills = bills.filter((bill) => ["open", "pending_approval"].includes(bill.status));
    const selectedBill = bills.find((bill) => bill.id === selectedBillId) ?? activeBills[0] ?? bills[0];

    return (
        <div className="fixed inset-0 z-40 flex justify-end">
            <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900 sm:h-full">
                <header className="flex items-start justify-between border-b border-slate-200 p-4 dark:border-slate-800">
                    <div>
                        <p className="text-xs uppercase tracking-wide text-slate-400">Meja</p>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            {session.table?.name ?? "Meja"}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {session.guest_count ?? "-"} tamu · {durationFor(session.opened_at)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Tutup"
                    >
                        <IconX size={20} />
                    </button>
                </header>

                <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                    <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Bill</p>
                    <div className="space-y-2">
                        {bills.map((bill) => (
                            <button
                                key={bill.id}
                                type="button"
                                onClick={() => onSelectBill(bill.id)}
                                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${
                                    selectedBill?.id === bill.id
                                        ? "border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                                        : "border-slate-200 dark:border-slate-700"
                                }`}
                            >
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    Bill {bill.sequence} · {bill.status} · {(bill.items ?? []).length} item
                                </span>
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {formatPrice(bill.grand_total)}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    <p className="text-sm text-slate-500">Pilih bill untuk melihat item.</p>
                </div>
            </aside>
        </div>
    );
}
```

- [ ] **Step 3: Modify `Tables/Index.jsx`**

Change the component signature and imports:

```jsx
import OpenTableModal from "@/Components/DineIn/OpenTableModal";
import BillDrawer from "@/Components/DineIn/BillDrawer";
import { IconArmchair } from "@tabler/icons-react";

export default function Index({ tables, areas, sessions = [], filters }) {
```

Add state and derived values after the existing state declarations:

```jsx
    const [openTableTarget, setOpenTableTarget] = useState(null);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [selectedBillId, setSelectedBillId] = useState(null);
    const canProcessBills = can("dine-bills-process");
    const sessionsById = Object.fromEntries((sessions ?? []).map((session) => [session.dine_table_id, session]));
    const activeSession = activeSessionId
        ? (sessions ?? []).find((session) => session.id === activeSessionId)
        : null;
```

Update `TableShape` coloring by adding an `occupied` prop:

```jsx
function TableShape({ table, onDragStart, isSelected, onClick }) {
    const { shape, name, is_active, occupancy } = table;
    const occupied = Boolean(occupancy);
    const colorClass = !is_active
        ? "fill-slate-200 dark:fill-slate-700"
        : occupied
          ? "fill-warning-200 dark:fill-warning-800"
          : isSelected
            ? "fill-primary-500"
            : "fill-primary-200 dark:fill-primary-800";
```

Change the click handler in `tables.map`:

```jsx
                                onClick={(t) => {
                                    setSelectedTable(t);
                                    const session = sessionsById[t.id];
                                    if (session && canProcessBills) {
                                        setActiveSessionId(session.id);
                                        setSelectedBillId(
                                            (session.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
                                        );
                                    }
                                }}
```

Add an occupancy badge inside the selected-table panel:

```jsx
                            <div>
                                <p className="font-medium text-slate-800 dark:text-slate-200">{selectedTable.name}</p>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {selectedTable.area?.name ?? "Tanpa area"} · {selectedTable.capacity} orang ·{" "}
                                    {selectedTable.occupancy
                                        ? `Terisi · ${selectedTable.occupancy.guest_count ?? "-"} tamu · ${formatPrice(selectedTable.occupancy.running_total)}`
                                        : selectedTable.is_active
                                          ? "Tersedia"
                                          : "Nonaktif"}
                                </p>
                            </div>
```

Add a `formatPrice` helper near `GRID_SIZE`:

```jsx
const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });
```

Add the occupancy filter buttons after the existing status buttons:

```jsx
                    <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter okupansi meja">
                        {[["all", "Semua okupansi"], ["available", "Tersedia"], ["occupied", "Terisi"]].map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={(filters?.occupancy ?? "all") === value}
                                onClick={() =>
                                    router.get(
                                        route("dine-tables.index"),
                                        {
                                            ...(filterArea ? { area_id: filterArea } : {}),
                                            ...(filterStatus !== "all" ? { is_active: filterStatus } : {}),
                                            ...(value !== "all" ? { occupancy: value } : {}),
                                        },
                                        { preserveScroll: true, preserveState: true }
                                    )
                                }
                                className={`min-h-11 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                    (filters?.occupancy ?? "all") === value
                                        ? "bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-400"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
```

Add an "Buka Meja" button in the selected-table panel:

```jsx
                                    {canProcessBills && !selectedTable.occupancy && selectedTable.is_active && (
                                        <Button
                                            type="button"
                                            icon={<IconArmchair size={16} />}
                                            label="Buka Meja"
                                            onClick={() => setOpenTableTarget(selectedTable)}
                                            className="min-h-11 border bg-success-100 border-success-200 text-success-700 dark:bg-success-900/50 dark:border-success-800 dark:text-success-300"
                                        />
                                    )}
```

Render the modal and drawer before the closing fragment:

```jsx
            <OpenTableModal
                show={Boolean(openTableTarget)}
                table={openTableTarget}
                onClose={() => setOpenTableTarget(null)}
                onSuccess={() => setOpenTableTarget(null)}
            />

            <BillDrawer
                session={activeSession}
                selectedBillId={selectedBillId}
                onSelectBill={setSelectedBillId}
                onClose={() => {
                    setActiveSessionId(null);
                    setSelectedBillId(null);
                }}
            />
```

- [ ] **Step 4: Build the frontend**

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

Expected: build succeeds.

- [ ] **Step 5: Commit**

```bash
git add resources/js/Components/DineIn/OpenTableModal.jsx \
  resources/js/Components/DineIn/BillDrawer.jsx \
  resources/js/Pages/Dashboard/DineIn/Tables/Index.jsx
git commit -m "feat(dine-in): show occupancy and open tables on the floor plan"
```

---

### Task 11: Bill Drawer UI

**Files**
- Modify: `resources/js/Components/DineIn/BillDrawer.jsx`
- Create: `resources/js/Components/DineIn/SplitBillModal.jsx`

**Interfaces**
- Consumes: `session.bills[].items[]` with `product`, `modifiers`, `note`, `voided_at`; routes `dine-bills.void-item`, `dine-bills.split`.
- Produces: bill selector, item list with void action, split modal.

- [ ] **Step 1: Create `SplitBillModal.jsx`**

```jsx
import React, { useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/Dashboard/Modal";
import Button from "@/Components/Dashboard/Button";
import toast from "react-hot-toast";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

export default function SplitBillModal({ show, bill, onClose }) {
    const [selected, setSelected] = useState([]);
    const items = useMemo(
        () => (bill?.items ?? []).filter((item) => !item.voided_at),
        [bill]
    );

    const toggle = (itemId) => {
        setSelected((current) =>
            current.includes(itemId)
                ? current.filter((id) => id !== itemId)
                : [...current, itemId]
        );
    };

    const total = items
        .filter((item) => selected.includes(item.id))
        .reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

    const submit = () => {
        if (selected.length === 0) {
            toast.error("Pilih minimal satu item.");
            return;
        }

        router.post(
            route("dine-bills.split", bill.id),
            { item_ids: selected },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success("Bill berhasil dipisah.");
                    setSelected([]);
                    onClose();
                },
                onError: () => toast.error("Gagal memisah bill."),
            }
        );
    };

    return (
        <Modal show={show} onClose={onClose} title={`Split Bill ${bill?.sequence ?? ""}`} maxWidth="lg">
            <div className="space-y-2">
                {items.map((item) => (
                    <label
                        key={item.id}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                        <span className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={selected.includes(item.id)}
                                onChange={() => toggle(item.id)}
                                className="h-4 w-4 rounded border-slate-300 text-primary-500"
                            />
                            <span>
                                <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                                    {item.product?.title ?? "Produk"}
                                </span>
                                <span className="block text-xs text-slate-500">
                                    {item.qty} × {formatPrice(item.price)}
                                </span>
                            </span>
                        </span>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {formatPrice(Number(item.price) * Number(item.qty))}
                        </span>
                    </label>
                ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <span className="text-sm text-slate-500">Total pilihan</span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">{formatPrice(total)}</span>
            </div>

            <div className="mt-4 flex justify-end gap-3">
                <Button type="button" label="Batal" onClick={onClose} />
                <Button
                    type="button"
                    label="Pisahkan"
                    onClick={submit}
                    className="bg-primary-500 hover:bg-primary-600 text-white"
                />
            </div>
        </Modal>
    );
}
```

- [ ] **Step 2: Replace `BillDrawer.jsx` with the full drawer**

```jsx
import React, { useEffect, useState } from "react";
import { router } from "@inertiajs/react";
import {
    IconX,
    IconTrash,
    IconArrowsSplit,
    IconCash,
    IconPlus,
} from "@tabler/icons-react";
import SplitBillModal from "@/Components/DineIn/SplitBillModal";
import toast from "react-hot-toast";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

const durationFor = (openedAt) => {
    if (!openedAt) return "-";
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(openedAt).getTime()) / 60000));
    return `${Math.floor(minutes / 60)}j ${minutes % 60}m`;
};

export default function BillDrawer({ session, selectedBillId, onSelectBill, onClose }) {
    const [splitBill, setSplitBill] = useState(null);
    const bills = session?.bills ?? [];
    const activeBills = bills.filter((bill) => ["open", "pending_approval"].includes(bill.status));
    const selectedBill = bills.find((bill) => bill.id === selectedBillId) ?? activeBills[0] ?? bills[0];

    useEffect(() => {
        if (!selectedBill && activeBills.length > 0) {
            onSelectBill(activeBills[0].id);
        }
    }, [selectedBill, activeBills, onSelectBill]);

    if (!session) return null;

    const voidItem = (item) => {
        const reason = prompt(`Alasan void ${item.product?.title ?? "item"}?`);
        if (reason === null) return;

        router.delete(route("dine-bills.void-item", [selectedBill.id, item.id]), {
            data: { reason },
            preserveScroll: true,
            onSuccess: () => toast.success("Item di-void."),
            onError: () => toast.error("Gagal void item."),
        });
    };

    return (
        <div className="fixed inset-0 z-40 flex justify-end">
            <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900">
                <header className="flex items-start justify-between border-b border-slate-200 p-4 dark:border-slate-800">
                    <div>
                        <p className="text-xs uppercase tracking-wide text-slate-400">Meja</p>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            {session.table?.name ?? "Meja"}
                        </h2>
                        <p className="text-sm text-slate-500">
                            {session.guest_count ?? "-"} tamu · {durationFor(session.opened_at)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Tutup"
                    >
                        <IconX size={20} />
                    </button>
                </header>

                <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                    <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Bill</p>
                    <div className="space-y-2">
                        {bills.map((bill) => (
                            <button
                                key={bill.id}
                                type="button"
                                onClick={() => onSelectBill(bill.id)}
                                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${
                                    selectedBill?.id === bill.id
                                        ? "border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                                        : "border-slate-200 dark:border-slate-700"
                                }`}
                            >
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    Bill {bill.sequence} · {bill.status} · {(bill.items ?? []).length} item
                                </span>
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {formatPrice(bill.grand_total)}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {!selectedBill ? (
                        <p className="text-sm text-slate-500">Belum ada bill.</p>
                    ) : (
                        <div className="space-y-2">
                            {(selectedBill.items ?? []).map((item) => (
                                <div
                                    key={item.id}
                                    className={`rounded-xl border p-3 ${
                                        item.voided_at
                                            ? "border-slate-200 opacity-60 dark:border-slate-700"
                                            : "border-slate-200 dark:border-slate-700"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {item.product?.title ?? "Produk"}
                                                {item.voided_at && (
                                                    <span className="ml-2 text-xs font-normal text-danger-500">VOID</span>
                                                )}
                                            </p>
                                            {(item.modifiers ?? []).map((modifier, index) => (
                                                <p
                                                    key={`${modifier.id ?? modifier.name}-${index}`}
                                                    className="text-[11px] text-slate-500"
                                                >
                                                    + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                                                    {modifier.name}
                                                </p>
                                            ))}
                                            {item.note && (
                                                <p className="text-[11px] italic text-slate-500">Catatan: {item.note}</p>
                                            )}
                                            <p className="text-xs text-slate-500">
                                                {item.qty} × {formatPrice(item.price)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                {formatPrice(Number(item.price) * Number(item.qty))}
                                            </p>
                                            {!item.voided_at && selectedBill.status === "open" && (
                                                <button
                                                    type="button"
                                                    onClick={() => voidItem(item)}
                                                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-danger-600"
                                                >
                                                    <IconTrash size={14} /> Void
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {selectedBill && (
                    <footer className="grid grid-cols-2 gap-2 border-t border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-4">
                        <button
                            type="button"
                            onClick={() => router.visit(route("transactions.index"))}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                            <IconPlus size={16} /> Tambah Item
                        </button>
                        <button
                            type="button"
                            onClick={() => setSplitBill(selectedBill)}
                            disabled={selectedBill.status !== "open"}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-medium text-slate-700 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200"
                        >
                            <IconArrowsSplit size={16} /> Split
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const target = prompt("ID sesi meja tujuan untuk digabung:");
                                if (target) {
                                    router.post(route("dine-sessions.merge", session.id), {
                                        target_session_id: Number(target),
                                    });
                                }
                            }}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                            Gabung
                        </button>
                        <button
                            type="button"
                            onClick={() => router.visit(route("transactions.index"))}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 text-sm font-medium text-white"
                        >
                            <IconCash size={16} /> Bayar
                        </button>
                    </footer>
                )}
            </aside>

            <SplitBillModal
                show={Boolean(splitBill)}
                bill={splitBill}
                onClose={() => setSplitBill(null)}
            />
        </div>
    );
}
```

- [ ] **Step 3: Build the frontend**

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 4: Commit**

```bash
git add resources/js/Components/DineIn/BillDrawer.jsx \
  resources/js/Components/DineIn/SplitBillModal.jsx
git commit -m "feat(dine-in): add bill drawer with void and split"
```

---

### Task 12: Bill Operation Modals

**Files**
- Create: `resources/js/Components/DineIn/MergeTableModal.jsx`, `resources/js/Components/DineIn/MoveTableModal.jsx`, `resources/js/Components/DineIn/SettleBillModal.jsx`
- Modify: `resources/js/Components/DineIn/BillDrawer.jsx`

**Interfaces**
- Consumes: `sessions`, `tables`, `customers`, `paymentGateways`, `defaultPaymentGateway`, `bankAccounts`.
- Produces: merge/move/settle forms using routes `dine-sessions.merge`, `dine-sessions.move`, `dine-bills.settle`.

- [ ] **Step 1: Create `MergeTableModal.jsx`**

```jsx
import React from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/Dashboard/Modal";
import Button from "@/Components/Dashboard/Button";

export default function MergeTableModal({ show, session, sessions, onClose }) {
    const targets = (sessions ?? []).filter(
        (candidate) => candidate.id !== session?.id && candidate.bills?.some((b) => b.status === "open")
    );

    const merge = (target) => {
        router.post(route("dine-sessions.merge", session.id), {
            target_session_id: target.id,
        }, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Modal show={show} onClose={onClose} title="Gabung Meja" maxWidth="md">
            <div className="space-y-2">
                {targets.length === 0 && (
                    <p className="text-sm text-slate-500">Tidak ada meja terisi lain yang bisa digabung.</p>
                )}
                {targets.map((target) => (
                    <button
                        key={target.id}
                        type="button"
                        onClick={() => merge(target)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left dark:border-slate-700"
                    >
                        <span className="text-sm font-medium">{target.table?.name ?? `Sesi ${target.id}`}</span>
                        <span className="text-xs text-slate-500">{target.bills?.length ?? 0} bill</span>
                    </button>
                ))}
            </div>
        </Modal>
    );
}
```

- [ ] **Step 2: Create `MoveTableModal.jsx`**

```jsx
import React from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/Dashboard/Modal";

export default function MoveTableModal({ show, session, tables, onClose }) {
    const targets = (tables ?? []).filter(
        (table) => table.id !== session?.dine_table_id && table.is_active && !table.occupancy
    );

    const move = (table) => {
        router.post(route("dine-sessions.move", session.id), {
            dine_table_id: table.id,
        }, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Modal show={show} onClose={onClose} title="Pindah Meja" maxWidth="md">
            <div className="space-y-2">
                {targets.length === 0 && (
                    <p className="text-sm text-slate-500">Tidak ada meja kosong yang tersedia.</p>
                )}
                {targets.map((table) => (
                    <button
                        key={table.id}
                        type="button"
                        onClick={() => move(table)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left dark:border-slate-700"
                    >
                        <span className="text-sm font-medium">{table.name}</span>
                        <span className="text-xs text-slate-500">{table.area?.name ?? "Tanpa area"}</span>
                    </button>
                ))}
            </div>
        </Modal>
    );
}
```

- [ ] **Step 3: Create `SettleBillModal.jsx`**

```jsx
import React, { useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import Modal from "@/Components/Dashboard/Modal";
import Button from "@/Components/Dashboard/Button";
import NumpadModal from "@/Components/POS/NumpadModal";
import toast from "react-hot-toast";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

export default function SettleBillModal({
    show,
    bill,
    customers = [],
    paymentGateways = [],
    bankAccounts = [],
    defaultPaymentGateway = "cash",
    onClose,
}) {
    const [customerId, setCustomerId] = useState("");
    const [voucherId, setVoucherId] = useState("");
    const [discount, setDiscount] = useState("");
    const [redeemPoints, setRedeemPoints] = useState("");
    const [paymentMethod, setPaymentMethod] = useState(defaultPaymentGateway);
    const [cash, setCash] = useState("");
    const [bankAccountId, setBankAccountId] = useState("");
    const [payLater, setPayLater] = useState(false);
    const [dueDate, setDueDate] = useState("");
    const [splitMode, setSplitMode] = useState(false);
    const [tenders, setTenders] = useState([
        { method: "cash", amount: "", cash_received: "", bank_account_id: "" },
        { method: "bank_transfer", amount: "", cash_received: "", bank_account_id: "" },
    ]);
    const [numpadOpen, setNumpadOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const customer = customers.find((candidate) => String(candidate.id) === String(customerId));
    const vouchers = customer?.vouchers ?? [];
    const subtotal = Number(bill?.subtotal ?? 0);
    const manualDiscount = Math.max(0, Number(discount || 0));
    const pointsDiscount = Math.max(0, Number(redeemPoints || 0)) * 100;
    const estimatedTotal = Math.max(0, subtotal - manualDiscount - pointsDiscount);
    const cashValue = Number(cash || 0);
    const change = Math.max(0, cashValue - estimatedTotal);
    const activeTenders = tenders.filter((tender) => tender.method && Number(tender.amount) > 0);

    const paymentOptions = useMemo(() => {
        const gateways = (paymentGateways ?? []).filter(
            (gateway) => gateway?.value && gateway.value.toLowerCase() !== "cash"
        );
        return [
            { value: "cash", label: "Tunai" },
            ...gateways.map((gateway) => ({ value: gateway.value, label: gateway.label ?? gateway.value })),
        ];
    }, [paymentGateways]);

    const updateTender = (index, patch) => {
        setTenders((current) =>
            current.map((tender, position) => (position === index ? { ...tender, ...patch } : tender))
        );
    };

    const submit = () => {
        if (!bill) return;
        if (payLater && (!customerId || !dueDate)) {
            toast.error("Nota barang memerlukan pelanggan dan jatuh tempo.");
            return;
        }
        if (!payLater && !splitMode && paymentMethod === "cash" && cashValue < estimatedTotal) {
            toast.error("Uang tunai kurang dari total.");
            return;
        }

        setSubmitting(true);
        router.post(
            route("dine-bills.settle", bill.id),
            {
                customer_id: customerId || null,
                customer_voucher_id: voucherId || null,
                discount: manualDiscount,
                redeem_points: Number(redeemPoints || 0),
                pay_later: payLater,
                due_date: payLater ? dueDate : null,
                cash: splitMode ? estimatedTotal : cashValue,
                payment_gateway: splitMode || payLater ? null : (paymentMethod === "cash" ? null : paymentMethod),
                bank_account_id: bankAccountId || null,
                tenders: splitMode
                    ? activeTenders.map((tender) => ({
                          method: tender.method,
                          amount: Number(tender.amount),
                          cash_received:
                              tender.method === "cash" ? Number(tender.cash_received || tender.amount) : null,
                          bank_account_id:
                              tender.method === "bank_transfer" ? tender.bank_account_id || null : null,
                      }))
                    : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    onClose();
                },
                onError: () => {
                    setSubmitting(false);
                    toast.error("Gagal membayar bill.");
                },
            }
        );
    };

    return (
        <>
            <Modal show={show} onClose={onClose} title={`Bayar Bill ${bill?.sequence ?? ""}`} maxWidth="lg">
                <div className="space-y-4">
                    <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>{formatPrice(subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Diskon</span>
                            <span>- {formatPrice(manualDiscount + pointsDiscount)}</span>
                        </div>
                        <div className="mt-1 flex justify-between font-bold">
                            <span>Estimasi Total</span>
                            <span>{formatPrice(estimatedTotal)}</span>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">Pelanggan</label>
                        <select
                            value={customerId}
                            onChange={(event) => {
                                setCustomerId(event.target.value);
                                setVoucherId("");
                                setRedeemPoints("");
                            }}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                        >
                            <option value="">Umum</option>
                            {customers.map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                    {candidate.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {customer?.is_loyalty_member && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Poin ({customer.loyalty_points ?? 0})</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={redeemPoints}
                                    onChange={(event) => setRedeemPoints(event.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Voucher</label>
                                <select
                                    value={voucherId}
                                    onChange={(event) => setVoucherId(event.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                                >
                                    <option value="">Tanpa voucher</option>
                                    {vouchers.map((voucher) => (
                                        <option key={voucher.id} value={voucher.id}>
                                            {voucher.code} - {voucher.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="mb-1 block text-sm font-medium">Diskon Manual (Rp)</label>
                        <input
                            type="number"
                            min="0"
                            value={discount}
                            onChange={(event) => setDiscount(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                        />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={payLater}
                            onChange={(event) => setPayLater(event.target.checked)}
                        />
                        Bayar belakangan (nota barang)
                    </label>

                    {payLater && (
                        <div>
                            <label className="mb-1 block text-sm font-medium">Jatuh Tempo</label>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(event) => setDueDate(event.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                            />
                        </div>
                    )}

                    {!payLater && (
                        <>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={splitMode}
                                    onChange={(event) => setSplitMode(event.target.checked)}
                                />
                                Split pembayaran (maks 2)
                            </label>

                            {!splitMode ? (
                                <>
                                    <div>
                                        <label className="mb-1 block text-sm font-medium">Metode</label>
                                        <select
                                            value={paymentMethod}
                                            onChange={(event) => setPaymentMethod(event.target.value)}
                                            className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                                        >
                                            {paymentOptions.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {paymentMethod === "cash" ? (
                                        <div>
                                            <label className="mb-1 block text-sm font-medium">Uang Tunai</label>
                                            <button
                                                type="button"
                                                onClick={() => setNumpadOpen(true)}
                                                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-left text-lg font-semibold dark:border-slate-700 dark:bg-slate-900"
                                            >
                                                {formatPrice(cashValue)}
                                            </button>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Kembalian: {formatPrice(change)}
                                            </p>
                                        </div>
                                    ) : paymentMethod === "bank_transfer" ? (
                                        <div>
                                            <label className="mb-1 block text-sm font-medium">Rekening Tujuan</label>
                                            <select
                                                value={bankAccountId}
                                                onChange={(event) => setBankAccountId(event.target.value)}
                                                className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                                            >
                                                <option value="">Pilih rekening</option>
                                                {bankAccounts.map((bank) => (
                                                    <option key={bank.id} value={bank.id}>
                                                        {bank.bank_name} - {bank.account_number}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ) : null}
                                </>
                            ) : (
                                <div className="space-y-3">
                                    {tenders.map((tender, index) => (
                                        <div
                                            key={index}
                                            className="grid gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:grid-cols-3"
                                        >
                                            <select
                                                value={tender.method}
                                                onChange={(event) => updateTender(index, { method: event.target.value })}
                                                className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
                                            >
                                                {paymentOptions.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <input
                                                type="number"
                                                placeholder="Nominal"
                                                value={tender.amount}
                                                onChange={(event) => updateTender(index, { amount: event.target.value })}
                                                className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
                                            />
                                            {tender.method === "bank_transfer" ? (
                                                <select
                                                    value={tender.bank_account_id}
                                                    onChange={(event) =>
                                                        updateTender(index, { bank_account_id: event.target.value })
                                                    }
                                                    className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
                                                >
                                                    <option value="">Rekening</option>
                                                    {bankAccounts.map((bank) => (
                                                        <option key={bank.id} value={bank.id}>
                                                            {bank.bank_name}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <input
                                                    type="number"
                                                    placeholder="Uang diterima"
                                                    value={tender.cash_received}
                                                    onChange={(event) =>
                                                        updateTender(index, { cash_received: event.target.value })
                                                    }
                                                    className="rounded-lg border border-slate-200 px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
                                                />
                                            )}
                                        </div>
                                    ))}
                                    <p className="text-xs text-slate-500">
                                        Total tender: {formatPrice(activeTenders.reduce((sum, tender) => sum + Number(tender.amount || 0), 0))}
                                    </p>
                                </div>
                            )}
                        </>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <Button type="button" label="Batal" onClick={onClose} />
                        <Button
                            type="button"
                            label="Bayar"
                            onClick={submit}
                            processing={submitting}
                            className="bg-primary-500 hover:bg-primary-600 text-white"
                        />
                    </div>
                </div>
            </Modal>

            <NumpadModal
                isOpen={numpadOpen}
                onClose={() => setNumpadOpen(false)}
                onConfirm={(value) => setCash(String(value))}
                title="Uang Tunai"
                initialValue={cashValue}
                isCurrency
            />
        </>
    );
}
```

- [ ] **Step 4: Wire the new modals into `BillDrawer.jsx`**

Add imports:

```jsx
import MergeTableModal from "@/Components/DineIn/MergeTableModal";
import MoveTableModal from "@/Components/DineIn/MoveTableModal";
import SettleBillModal from "@/Components/DineIn/SettleBillModal";
```

Change the signature:

```jsx
export default function BillDrawer({
    session,
    tables = [],
    sessions = [],
    customers = [],
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    selectedBillId,
    onSelectBill,
    onClose,
}) {
```

Add state:

```jsx
    const [mergeOpen, setMergeOpen] = useState(false);
    const [moveOpen, setMoveOpen] = useState(false);
    const [settleOpen, setSettleOpen] = useState(false);
```

Replace the "Gabung" button handler:

```jsx
                            onClick={() => setMergeOpen(true)}
```

Replace the "Bayar" button handler:

```jsx
                            onClick={() => setSettleOpen(true)}
```

Add a "Pindah" button before the Split button, and change the footer grid class from `sm:grid-cols-4` to `sm:grid-cols-5`, so the drawer shows Tambah Item, Pindah, Split, Gabung, and Bayar:

```jsx
                        <button
                            type="button"
                            onClick={() => setMoveOpen(true)}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                            Pindah
                        </button>
```

Render the modals at the end of the component:

```jsx
            <MergeTableModal
                show={mergeOpen}
                session={session}
                sessions={sessions}
                onClose={() => setMergeOpen(false)}
            />
            <MoveTableModal
                show={moveOpen}
                session={session}
                tables={tables}
                onClose={() => setMoveOpen(false)}
            />
            <SettleBillModal
                show={settleOpen}
                bill={selectedBill}
                customers={customers}
                paymentGateways={paymentGateways}
                bankAccounts={bankAccounts}
                defaultPaymentGateway={defaultPaymentGateway}
                onClose={() => setSettleOpen(false)}
            />
```

Pass the new props from `Tables/Index.jsx`:

```jsx
            <BillDrawer
                session={activeSession}
                tables={tables}
                sessions={sessions}
                customers={customers}
                paymentGateways={paymentGateways}
                defaultPaymentGateway={defaultPaymentGateway}
                bankAccounts={bankAccounts}
                selectedBillId={selectedBillId}
                onSelectBill={setSelectedBillId}
                onClose={() => {
                    setActiveSessionId(null);
                    setSelectedBillId(null);
                }}
            />
```

Update the page signature:

```jsx
export default function Index({
    tables,
    areas,
    sessions = [],
    customers = [],
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    filters,
}) {
```

- [ ] **Step 5: Build the frontend**

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 6: Commit**

```bash
git add resources/js/Components/DineIn/MergeTableModal.jsx \
  resources/js/Components/DineIn/MoveTableModal.jsx \
  resources/js/Components/DineIn/SettleBillModal.jsx \
  resources/js/Components/DineIn/BillDrawer.jsx \
  resources/js/Pages/Dashboard/DineIn/Tables/Index.jsx
git commit -m "feat(dine-in): add move, merge, and settle bill modals"
```

---

### Task 13: POS Table Mode

**Files**
- Create: `resources/js/Components/POS/TableSelector.jsx`
- Modify: `app/Http/Controllers/Apps/TransactionController.php`, `resources/js/Pages/Dashboard/Transactions/Index.jsx`

**Interfaces**
- Consumes: `dineTables`, `dineSessions` props; route `dine-bills.submit-cart`.
- Produces: table selector/chip, bill picker, "Kirim ke Meja"; normal checkout hidden while a table is selected.

- [ ] **Step 1: Add POS props in `TransactionController@index`**

Add imports:

```php
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Setting;
```

Add before the `return Inertia::render`:

```php
        $dineEnabled = Setting::getBool('dine_in_enabled', true);
        $dineTables = $dineEnabled
            ? DiningTable::with('area')->active()->orderBy('name')->get()
            : collect();
        $dineSessions = $dineEnabled
            ? DineSession::with(['bills:id,dine_session_id,sequence,status,grand_total'])
                ->where('status', DineSession::STATUS_OPEN)
                ->get()
            : collect();
```

Add to the Inertia props:

```php
            'dineTables' => $dineTables,
            'dineSessions' => $dineSessions,
```

- [ ] **Step 2: Create `TableSelector.jsx`**

```jsx
import React, { useMemo } from "react";
import { IconArmchair, IconX } from "@tabler/icons-react";

const formatPrice = (value = 0) =>
    Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    });

export default function TableSelector({
    tables = [],
    sessions = [],
    selectedTable,
    selectedBillId,
    onSelectTable,
    onSelectBill,
    onClear,
}) {
    const openSessions = useMemo(
        () => Object.fromEntries((sessions ?? []).map((session) => [session.dine_table_id, session])),
        [sessions]
    );
    const selectedSession = selectedTable ? openSessions[selectedTable.id] : null;
    const openBills = (selectedSession?.bills ?? []).filter((bill) => bill.status === "open");

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Mode Meja (Dine-In)
                </label>
                {selectedTable && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500"
                    >
                        <IconX size={14} /> Lepas meja
                    </button>
                )}
            </div>

            <select
                value={selectedTable?.id ?? ""}
                onChange={(event) => {
                    const table = tables.find((candidate) => String(candidate.id) === event.target.value);
                    onSelectTable(table ?? null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
                <option value="">Transaksi biasa (tanpa meja)</option>
                {tables.map((table) => {
                    const session = openSessions[table.id];
                    return (
                        <option key={table.id} value={table.id}>
                            {table.name} · {session ? "Terisi" : "Tersedia"}
                        </option>
                    );
                })}
            </select>

            {selectedTable && (
                <div className="flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-sm text-primary-700 dark:bg-primary-950/30 dark:text-primary-300">
                    <IconArmchair size={16} />
                    <span className="font-medium">{selectedTable.name}</span>
                    {selectedSession && (
                        <span className="text-xs text-primary-600 dark:text-primary-400">
                            {selectedSession.bills?.length ?? 0} bill
                        </span>
                    )}
                </div>
            )}

            {selectedTable && (
                <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                        Kirim ke Bill
                    </label>
                    <select
                        value={selectedBillId ?? ""}
                        onChange={(event) => onSelectBill(Number(event.target.value) || null)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                        <option value="">Pilih bill</option>
                        {openBills.map((bill) => (
                            <option key={bill.id} value={bill.id}>
                                Bill {bill.sequence} · {formatPrice(bill.grand_total)}
                            </option>
                        ))}
                    </select>
                    {openBills.length === 0 && (
                        <p className="mt-1 text-xs text-warning-600">Meja belum memiliki bill terbuka.</p>
                    )}
                </div>
            )}
        </div>
    );
}
```

- [ ] **Step 3: Modify `Transactions/Index.jsx`**

Add the import:

```jsx
import TableSelector from "@/Components/POS/TableSelector";
```

Add props:

```jsx
export default function Index({
    carts = [],
    carts_total = 0,
    heldCarts = [],
    customers = [],
    products = [],
    categories = [],
    initialPricingPreview = { items: [], summary: {} },
    paymentGateways = [],
    defaultPaymentGateway = "cash",
    bankAccounts = [],
    warehouses = [],
    loyaltyTierOptions = [],
    dineTables = [],
    dineSessions = [],
}) {
```

Add state after `paymentMethod`:

```jsx
    const [selectedDineTable, setSelectedDineTable] = useState(null);
    const [selectedDineBillId, setSelectedDineBillId] = useState(null);
```

Add selectors after `const splitRemaining = payable - splitTotal;`:

```jsx
    const selectedDineSession = selectedDineTable
        ? (dineSessions ?? []).find((session) => session.dine_table_id === selectedDineTable.id)
        : null;
    const selectedDineBills = (selectedDineSession?.bills ?? []).filter((bill) => bill.status === "open");
```

Add a handler after `handleSubmitTransaction`:

```jsx
    const handleSendToTable = () => {
        if (!selectedDineBillId) {
            toast.error("Pilih bill tujuan terlebih dahulu.");
            return;
        }
        if (!carts.length) {
            toast.error("Keranjang kosong.");
            return;
        }

        setIsSubmitting(true);

        router.post(
            route("dine-bills.submit-cart", selectedDineBillId),
            {},
            {
                onSuccess: () => {
                    setDiscountInput("");
                    setRedeemPointsInput("");
                    setCashInput("");
                    setShippingInput("");
                    setSelectedCustomer(null);
                    setSelectedBankAccount(null);
                    resetSplitTenders();
                    setSelectedVoucherId("");
                    setPaymentMethod(defaultPaymentGateway ?? "cash");
                    setPayLater(false);
                    setDueDate("");
                    setOrderType("in_store");
                    setOrderNote("");
                    setSelectedDineTable(null);
                    setSelectedDineBillId(null);
                    setIsSubmitting(false);
                    toast.success("Pesanan dikirim ke meja.");
                },
                onError: () => {
                    setIsSubmitting(false);
                    toast.error("Gagal mengirim ke meja.");
                },
            }
        );
    };
```

Add the selector above the customer select block (before `<div data-tour="pos-customer"`):

```jsx
                    {dineTables.length > 0 && (
                        <div className="border-b border-slate-200 dark:border-slate-800 flex-shrink-0 p-3">
                            <TableSelector
                                tables={dineTables}
                                sessions={dineSessions}
                                selectedTable={selectedDineTable}
                                selectedBillId={selectedDineBillId}
                                onSelectTable={(table) => {
                                    setSelectedDineTable(table);
                                    const session = table
                                        ? (dineSessions ?? []).find((candidate) => candidate.dine_table_id === table.id)
                                        : null;
                                    setSelectedDineBillId(
                                        (session?.bills ?? []).find((bill) => bill.status === "open")?.id ?? null
                                    );
                                }}
                                onSelectBill={setSelectedDineBillId}
                                onClear={() => {
                                    setSelectedDineTable(null);
                                    setSelectedDineBillId(null);
                                }}
                            />
                        </div>
                    )}
```

Hide the normal payment details while a table is selected. Find `<div data-tour="pos-payment" className="p-3 space-y-4">` and change its class to:

```jsx
<div
    data-tour="pos-payment"
    className={`p-3 space-y-4 ${selectedDineTable ? "hidden" : ""}`}
>
```

Leave the existing submit button unchanged. After the closing `</div>` of the `data-tour="pos-payment"` container (before the closing `</div>` of the right panel), insert the send-to-table button:

```jsx
                        {selectedDineTable && (
                            <div className="border-t border-slate-200 dark:border-slate-800 flex-shrink-0 p-3">
                                <button
                                    type="button"
                                    onClick={handleSendToTable}
                                    disabled={!carts.length || !selectedDineBillId || isSubmitting}
                                    className={`w-full h-12 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                                        carts.length && selectedDineBillId && !isSubmitting
                                            ? "bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30"
                                            : "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                                    }`}
                                >
                                    {isSubmitting ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <IconReceipt size={18} />
                                            <span>Kirim ke Meja</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
```

- [ ] **Step 4: Build the frontend**

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 5: Commit**

```bash
git add resources/js/Components/POS/TableSelector.jsx \
  app/Http/Controllers/Apps/TransactionController.php \
  resources/js/Pages/Dashboard/Transactions/Index.jsx
git commit -m "feat(pos): send cashier carts to a dine-in bill"
```

---

### Task 14: Dine Orders Page

**Files**
- Modify: `app/Http/Controllers/Apps/DineOrderController.php`, `app/Http/Controllers/Api/V1/DineOrderController.php`
- Modify: `resources/js/Pages/Dashboard/DineIn/Orders/Index.jsx`

**Interfaces**
- Consumes: `DineOrder::session()`, `DineOrderItem::bill()`.
- Produces: accepted orders expose `dine_session_id` and session table; page links to the floor plan and shows completed/cancelled labels.

- [ ] **Step 1: Eager-load session data**

In both `DineOrderController@index` and `Api\V1\DineOrderController@listOrders`, change the query eager load to:

```php
        $orders = DineOrder::with(['table.area', 'session.table', 'items.product', 'items.bill'])
            ->whereIn('status', [
                DineOrder::STATUS_SUBMITTED,
                DineOrder::STATUS_ACCEPTED,
                DineOrder::STATUS_COMPLETED,
                DineOrder::STATUS_CANCELLED,
            ])
```

- [ ] **Step 2: Update `Orders/Index.jsx`**

Add imports:

```jsx
import { IconArmchair } from "@tabler/icons-react";
```

Add the link inside the actions block for accepted/completed orders:

```jsx
                                            {order.dine_session_id && ["accepted", "completed"].includes(order.status) && (
                                                <Button
                                                    type="link"
                                                    href={route("dine-tables.index")}
                                                    label="Lihat Meja & Bill"
                                                    icon={<IconArmchair size={16} strokeWidth={1.5} />}
                                                    className="border border-primary-200 text-primary-600 hover:bg-primary-50 dark:border-primary-800 dark:text-primary-400"
                                                />
                                            )}
```

Add the bill label under each item row:

```jsx
                                                    {item.bill && (
                                                        <p className="text-[11px] text-slate-400">
                                                            Bill {item.bill.sequence} · {item.bill.status}
                                                        </p>
                                                    )}
```

- [ ] **Step 3: Build the frontend**

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 4: Commit**

```bash
git add app/Http/Controllers/Apps/DineOrderController.php \
  app/Http/Controllers/Api/V1/DineOrderController.php \
  resources/js/Pages/Dashboard/DineIn/Orders/Index.jsx
git commit -m "feat(dine-in): link accepted orders to their table session"
```

---

### Task 15: `dine:backfill-bills` Command

**Files**
- Create: `app/Console/Commands/BackfillDineBills.php`
- Test: `tests/Feature/DineIn/BackfillDineBillsTest.php`

**Interfaces**
- Consumes: legacy accepted `DineOrder` rows with `transaction_id`, their items, and products.
- Produces: `dine:backfill-bills {--dry-run}`  idempotently creates one closed session and one settled bill per legacy accepted order, links items, and sets `dine_session_id`/`source`.

- [ ] **Step 1: Write the failing command test**

```php
<?php

namespace Tests\Feature\DineIn;

use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BackfillDineBillsTest extends TestCase
{
    use RefreshDatabase;

    public function test_backfill_is_idempotent(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);
        $cashier = User::where('email', 'cashier@gmail.com')->first();
        $cashier->markEmailAsVerified();
        $warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
        ]);
        $category = Category::create([
            'name' => 'Kategori Test',
            'image' => 'categories/test.jpg',
            'description' => 'Kategori untuk test',
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'is_active' => true]);
        $table = DiningTable::create([
            'dine_area_id' => $area->id,
            'name' => 'Meja Legacy',
            'is_active' => true,
            'capacity' => 4,
        ]);
        $product = Product::create([
            'title' => 'Menu Legacy',
            'sku' => 'SKU-LEG-'.uniqid(),
            'buy_price' => 4000,
            'sell_price' => 10000,
            'stock' => 10,
            'image' => 'products/test.jpg',
            'barcode' => 'BC-LEG-'.uniqid(),
            'description' => 'Produk test',
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $product->warehouses()->attach($warehouse->id, ['stock' => 10]);

        $transaction = Transaction::create([
            'cashier_id' => $cashier->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => 'TRX-LEGACY-1',
            'cash' => 20000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 20000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'order_type' => 'in_store',
        ]);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'access_token' => 'legacy-'.uniqid(),
            'status' => DineOrder::STATUS_ACCEPTED,
            'source' => DineOrder::SOURCE_QR,
            'transaction_id' => $transaction->id,
            'subtotal' => 20000,
            'item_count' => 2,
            'cashier_id' => $cashier->id,
        ]);
        $order->items()->create([
            'product_id' => $product->id,
            'qty' => 2,
            'price' => 10000,
            'unit_cost' => 4000,
            'tax_type' => 'exclusive',
            'tax_rate' => 0,
        ]);

        $this->artisan('dine:backfill-bills')->assertSuccessful();
        $this->artisan('dine:backfill-bills')->assertSuccessful();

        $this->assertSame(1, DineSession::count());
        $this->assertSame(1, DineBill::count());
        $this->assertSame(DineSession::STATUS_CLOSED, DineSession::first()->status);
        $this->assertSame(DineBill::STATUS_SETTLED, DineBill::first()->status);
        $this->assertSame($transaction->id, DineBill::first()->transaction_id);
        $this->assertNotNull($order->fresh()->dine_session_id);
        $this->assertNotNull($order->fresh()->items()->first()->dine_bill_id);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
rtk php artisan test --filter=BackfillDineBillsTest
```

Expected: failure because the command does not exist.

- [ ] **Step 3: Implement the command**

```php
<?php

namespace App\Console\Commands;

use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\Transaction;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class BackfillDineBills extends Command
{
    protected $signature = 'dine:backfill-bills {--dry-run}';

    protected $description = 'Create closed sessions and settled historical bills for legacy accepted dine-in orders';

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $count = 0;

        DineOrder::query()
            ->where('status', DineOrder::STATUS_ACCEPTED)
            ->whereNotNull('transaction_id')
            ->whereNull('dine_session_id')
            ->with(['items', 'table.area'])
            ->orderBy('id')
            ->chunkById(100, function ($orders) use ($dryRun, &$count) {
                foreach ($orders as $order) {
                    if (DineBill::where('transaction_id', $order->transaction_id)->exists()) {
                        continue;
                    }

                    $transaction = Transaction::find($order->transaction_id);

                    if (! $transaction) {
                        continue;
                    }

                    if ($dryRun) {
                        $this->line("Would backfill order #{$order->id} ({$transaction->invoice})");
                        $count++;

                        continue;
                    }

                    DB::transaction(function () use ($order, $transaction) {
                        $session = DineSession::create([
                            'dine_table_id' => $order->dine_table_id,
                            'status' => DineSession::STATUS_CLOSED,
                            'opened_by' => $order->cashier_id,
                            'opened_at' => $order->submitted_at ?? $order->created_at ?? now(),
                            'closed_at' => $transaction->created_at ?? now(),
                        ]);

                        $bill = DineBill::create([
                            'dine_session_id' => $session->id,
                            'sequence' => 1,
                            'status' => DineBill::STATUS_SETTLED,
                            'customer_id' => $order->customer_id,
                            'subtotal' => (int) $order->subtotal,
                            'discount_total' => (int) $transaction->discount,
                            'tax_total' => (int) $transaction->tax_total,
                            'grand_total' => (int) $transaction->grand_total,
                            'transaction_id' => $transaction->id,
                            'settled_at' => $transaction->created_at ?? now(),
                            'created_by' => $order->cashier_id,
                        ]);

                        $order->items()->update(['dine_bill_id' => $bill->id]);
                        $order->update([
                            'dine_session_id' => $session->id,
                            'source' => DineOrder::SOURCE_QR,
                            'status' => DineOrder::STATUS_COMPLETED,
                        ]);
                    });

                    $count++;
                }
            });

        $this->info(($dryRun ? 'Dry run: ' : 'Backfilled ').$count.' order(s).');

        return self::SUCCESS;
    }
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
rtk php artisan test --filter=BackfillDineBillsTest
```

- [ ] **Step 5: Commit**

```bash
git add app/Console/Commands/BackfillDineBills.php \
  tests/Feature/DineIn/BackfillDineBillsTest.php
git commit -m "feat(dine-in): add legacy bill backfill command"
```

---

### Task 16: Docs and Full Verification

**Files**
- Modify: `docs/features/dine-in.md`, `docs/feature-index.md`, `docs/architecture-overview.md`, `docs/testing-manual.md`

**Interfaces**
- Consumes: all prior tasks.
- Produces: documented session/bill lifecycle, staff-round and settlement flows, and QA steps.

- [ ] **Step 1: Update `docs/features/dine-in.md`**

Add a section with this content:

```markdown
## Sessions and bills (Phase B)

Dine-in now uses a table lifecycle:

1. Staff open a table from the floor plan, or the first accepted QR order opens it automatically.
2. Accepted QR orders and staff rounds from POS belong to a session and a bill.
3. Stock leaves inventory at accept, not at settlement. Batch allocations are stored in `dine_order_item_batch_allocations`.
4. Void restores product, warehouse, and batch stock and writes an `in` mutation plus an audit log.
5. Split, move, and merge never touch stock.
6. Settlement creates exactly one Transaction, copies active items and modifiers to `transaction_details`, and creates profit rows from the snapshotted `unit_cost`.
7. Manual discounts above the configured threshold put the bill into `pending_approval`; approval settles it and denial reopens it.

Routes: `dine-sessions.store|close|move|merge` and `dine-bills.submit-cart|void-item|split|settle`.
Permissions: `dine-bills-access` and `dine-bills-process`.
```

- [ ] **Step 2: Update `docs/feature-index.md`**

Add this row to the feature table:

```markdown
| Dine-in Sessions & Bills | [dine-in.md](features/dine-in.md) | ✅ |
```

- [ ] **Step 3: Update `docs/architecture-overview.md`**

Add this paragraph:

```markdown
Dine-in separates inventory timing from revenue timing. `DineOrderService::accept()` locks the order, ensures an open `DineSession`, assigns a `DineBill`, snapshots `unit_cost`/`tax_type`/`tax_rate`, deducts stock, and writes `dine_order_item_batch_allocations`. It creates no `Transaction`. `DineBillSettlementService::settle()` locks the bill and its active items, applies voucher/points/manual discounts, computes tax from item snapshots with `TaxService`, resolves tenders and gateways with the POS services, writes one `Transaction`, and marks the bill settled. Discount approval is the only branch that leaves a bill in `pending_approval`.
```

- [ ] **Step 4: Update `docs/testing-manual.md`**

Append this checklist:

```markdown
### Dine-in table lifecycle

1. Open a table with 2 guests. The floor plan shows occupied with guest count, duration, and running total.
2. Submit a QR order and accept it. Confirm the session/bill exists, stock drops, and no Transaction exists yet.
3. From POS table mode, add a second round and press "Kirim ke Meja". Confirm items land on the chosen bill and the cart clears.
4. Void one item. Confirm product/warehouse/batch stock returns and the stock mutation is `in`.
5. Split the bill. Confirm selected items move to a new bill and both totals recompute.
6. Merge two occupied tables. Confirm open bills move, sequences renumber, and the source table becomes available.
7. Settle each bill with cash. Confirm change, one Transaction per bill, completed orders, and a free table.
8. Repeat with split tender, bank transfer, gateway pending, pay later, voucher, points, and manual discount above the approval threshold.
```

- [ ] **Step 5: Run focused regressions**

```bash
rtk php artisan test --filter=Dine
rtk php artisan test --filter=CheckoutServiceTest
rtk php artisan test --filter=PosApi
```

- [ ] **Step 6: Run the full suite, formatter, and build**

```bash
rtk php artisan test
vendor/bin/pint
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 7: Commit**

```bash
git add docs/features/dine-in.md docs/feature-index.md \
  docs/architecture-overview.md docs/testing-manual.md
git commit -m "docs(dine-in): document table sessions and bills"
```

---

## Self-Review Notes

- Every stock mutation path has a matching lock: accept and staff rounds lock `product_warehouse` and `product_batches`; void locks the same rows before restoring.
- Settlement never calls stock services. It reads item snapshots and creates `Transaction`, `TransactionDetail`, modifiers, profits, tenders, and receivables only.
- Split and merge move bills/items without touching money or stock; void is the only reversal path.
- The bill is the only Transaction owner. `transactions` gains no `dine_bill_id`, so there is no circular ownership.
- `dine_orders.transaction_id` is retained for legacy rows and is never written by the new flow.
- All new routes use `dine-bills-access`/`dine-bills-process`; accept/reject remain under `dine-orders-access`/`dine-orders-process`.
- Additive migrations only. `dine:backfill-bills` is idempotent by checking `dine_bills.transaction_id` and `dine_orders.dine_session_id`.