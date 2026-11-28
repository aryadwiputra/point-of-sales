# F&B Phase C — Kitchen Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Route sold items to kitchen stations, create one ticket per source round per station, and let kitchen staff run a polling KDS through `queued → cooking → ready` without touching prices, stock, or payments.

**Architecture:** Six additive tables plus a central `KitchenTicketService`. Existing dine-in accept/staff-round and checkout paths call the service inside their current DB transactions. Two dashboard controllers serve the KDS JSON board and station administration page.

**Tech Stack:** Laravel 13, PHP 8.3, Inertia 3 + React 19, Tailwind 3, PHPUnit 12 (SQLite `:memory:`), Spatie Permission.

**Spec:** `docs/superpowers/specs/2026-11-25-fnb-kitchen-operations-design.md`

## Global Constraints

- No new Composer or npm packages, no websockets/broadcasting, no queues/events; polling every 5 seconds.
- Ticket creation runs inside the caller's existing DB transaction. Never open a second outer transaction around accept/checkout.
- No prices, costs, payment state, or customer identity on KDS responses.
- Error/toast strings are Indonesian; code and tests are English.
- Tests use SQLite `:memory:`; every product fixture needs `category_id`; customer fixtures need `address`; products under test use `tax_rate = 0`.
- Never run the demo seeder. Do not stage `docs/superpowers/`, PNGs, `api.json`, or `.playwright-mcp`.
- If `php artisan test` is intercepted, use `rtk php artisan test --filter=...`. Run Pint with `rtk pint` on changed PHP files.
- Stage only the files named in the task and commit with the task's stated message.

## File Map

**Create**
- `database/migrations/2026_11_25_200001_create_kitchen_stations_table.php`
- `database/migrations/2026_11_25_200002_create_kitchen_station_categories_table.php`
- `database/migrations/2026_11_25_200003_create_product_kitchen_station_overrides_table.php`
- `database/migrations/2026_11_25_200004_create_kitchen_station_user_table.php`
- `database/migrations/2026_11_25_200005_create_kitchen_tickets_table.php`
- `database/migrations/2026_11_25_200006_create_kitchen_ticket_items_table.php`
- `app/Models/KitchenStation.php`
- `app/Models/KitchenStationCategory.php`
- `app/Models/ProductKitchenStationOverride.php`
- `app/Models/KitchenTicket.php`
- `app/Models/KitchenTicketItem.php`
- `app/Services/KitchenTicketService.php`
- `app/Http/Controllers/Apps/KitchenController.php`
- `app/Http/Controllers/Apps/KitchenStationController.php`
- `resources/js/Pages/Dashboard/Kitchen/Index.jsx`
- `resources/js/Pages/Dashboard/Kitchen/Stations/Index.jsx`
- `resources/js/Components/Kitchen/TicketCard.jsx`
- `resources/js/Components/Kitchen/StationTabs.jsx`
- `docs/features/kitchen.md`

**Modify**
- `app/Models/User.php`
- `app/Services/DineOrderService.php`
- `app/Services/DineStaffOrderService.php`
- `app/Services/DineBillService.php`
- `app/Services/CheckoutService.php`
- `app/Http/Controllers/Auth/AuthenticatedSessionController.php`
- `routes/web.php`
- `database/seeders/PermissionSeeder.php`
- `database/seeders/RoleSeeder.php`
- `resources/js/Utils/Menu.jsx`
- `resources/js/i18n/locales/id.json`
- `resources/js/i18n/locales/en.json`
- `docs/feature-index.md`
- `docs/architecture-overview.md`
- `docs/testing-manual.md`

---

### Task 1: Kitchen Schema and Models

**Files:**
- Create: `database/migrations/2026_11_25_200001_create_kitchen_stations_table.php`
- Create: `database/migrations/2026_11_25_200002_create_kitchen_station_categories_table.php`
- Create: `database/migrations/2026_11_25_200003_create_product_kitchen_station_overrides_table.php`
- Create: `database/migrations/2026_11_25_200004_create_kitchen_station_user_table.php`
- Create: `database/migrations/2026_11_25_200005_create_kitchen_tickets_table.php`
- Create: `database/migrations/2026_11_25_200006_create_kitchen_ticket_items_table.php`
- Create: `app/Models/KitchenStation.php`
- Create: `app/Models/KitchenStationCategory.php`
- Create: `app/Models/ProductKitchenStationOverride.php`
- Create: `app/Models/KitchenTicket.php`
- Create: `app/Models/KitchenTicketItem.php`
- Modify: `app/Models/User.php`
- Test: `tests/Feature/Kitchen/KitchenSchemaTest.php`

**Interfaces:**
- Consumes: existing `Outlet`, `Warehouse`, `Category`, `Product`, `DineOrder`, `DineOrderItem`, `Transaction`, `TransactionDetail`, `User`.
- Produces: models and constants used by every later task. `KitchenTicket::STATUS_OPEN|STATUS_READY|STATUS_CANCELLED|STATUS_CLOSED`, `KitchenTicketItem::STATUS_QUEUED|STATUS_COOKING|STATUS_READY|STATUS_CANCELLED`, `KitchenTicketItem::isActive(): bool`.

- [ ] **Step 1: Write the failing schema test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Category;
use App\Models\DiningTable;
use App\Models\DineOrder;
use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class KitchenSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_kitchen_tables_and_columns_exist(): void
    {
        foreach ([
            'kitchen_stations',
            'kitchen_station_categories',
            'product_kitchen_station_overrides',
            'kitchen_station_user',
            'kitchen_tickets',
            'kitchen_ticket_items',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table {$table}");
        }

        foreach ([
            'kitchen_stations' => ['outlet_id', 'name', 'sort_order', 'is_active'],
            'kitchen_tickets' => ['kitchen_station_id', 'outlet_id', 'dine_order_id', 'transaction_id', 'status', 'order_type', 'placed_at', 'ready_at', 'closed_at'],
            'kitchen_ticket_items' => ['kitchen_ticket_id', 'dine_order_item_id', 'transaction_detail_id', 'product_name', 'qty', 'modifiers_text', 'note', 'status', 'cancel_reason', 'started_at', 'ready_at', 'cancelled_at'],
        ] as $table => $columns) {
            foreach ($columns as $column) {
                $this->assertTrue(Schema::hasColumn($table, $column), "Missing {$table}.{$column}");
            }
        }
    }

    public function test_kitchen_models_relate_and_cast(): void
    {
        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $category = Category::create(['name' => 'Minuman', 'image' => 'categories/test.jpg', 'description' => 'Minuman']);
        $station = KitchenStation::create([
            'outlet_id' => $outlet->id,
            'name' => 'Bar',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        $user = User::factory()->create();

        $station->categories()->attach($category->id, ['outlet_id' => $outlet->id]);
        $station->users()->attach($user->id);

        $this->assertTrue($station->categories()->whereKey($category->id)->exists());
        $this->assertTrue($station->users()->whereKey($user->id)->exists());
        $this->assertTrue($user->kitchenStations()->whereKey($station->id)->exists());

        $ticket = KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'outlet_id' => $outlet->id,
            'order_type' => 'dine_in',
            'status' => KitchenTicket::STATUS_OPEN,
            'placed_at' => now(),
        ]);

        $item = KitchenTicketItem::create([
            'kitchen_ticket_id' => $ticket->id,
            'product_name' => 'Kopi Susu',
            'qty' => 2,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);

        $this->assertSame($station->id, $ticket->station->id);
        $this->assertSame($ticket->id, $item->ticket->id);
        $this->assertTrue($item->isActive());
        $this->assertSame('queued', $item->status);
        $this->assertSame(2, $item->qty);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenSchemaTest`
Expected: FAIL because the tables and model classes do not exist.

- [ ] **Step 3: Create the six migrations**

`2026_11_25_200001_create_kitchen_stations_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kitchen_stations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('outlet_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('name', 100);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['outlet_id', 'is_active', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_stations');
    }
};
```

`2026_11_25_200002_create_kitchen_station_categories_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kitchen_station_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kitchen_station_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->foreignId('outlet_id')->nullable()->constrained()->restrictOnDelete();
            $table->timestamps();

            $table->unique(['outlet_id', 'category_id']);
            $table->index('kitchen_station_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_station_categories');
    }
};
```

`2026_11_25_200003_create_product_kitchen_station_overrides_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_kitchen_station_overrides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('kitchen_station_id')->constrained()->cascadeOnDelete();
            $table->foreignId('outlet_id')->nullable()->constrained()->restrictOnDelete();
            $table->timestamps();

            $table->unique(['outlet_id', 'product_id']);
            $table->index('product_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_kitchen_station_overrides');
    }
};
```

`2026_11_25_200004_create_kitchen_station_user_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kitchen_station_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kitchen_station_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['kitchen_station_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_station_user');
    }
};
```

`2026_11_25_200005_create_kitchen_tickets_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kitchen_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kitchen_station_id')->constrained()->restrictOnDelete();
            $table->foreignId('outlet_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('dine_order_id')->nullable()->constrained('dine_orders')->nullOnDelete();
            $table->foreignId('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->string('status', 16)->default('open');
            $table->string('order_type', 20);
            $table->timestamp('placed_at');
            $table->timestamp('ready_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->unique(['dine_order_id', 'kitchen_station_id']);
            $table->unique(['transaction_id', 'kitchen_station_id']);
            $table->index(['outlet_id', 'status', 'placed_at']);
            $table->index(['kitchen_station_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_tickets');
    }
};
```

`2026_11_25_200006_create_kitchen_ticket_items_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kitchen_ticket_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kitchen_ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('dine_order_item_id')->nullable()->constrained('dine_order_items')->nullOnDelete();
            $table->foreignId('transaction_detail_id')->nullable()->constrained('transaction_details')->nullOnDelete();
            $table->string('product_name', 150);
            $table->integer('qty');
            $table->string('modifiers_text', 500)->nullable();
            $table->string('note', 255)->nullable();
            $table->string('status', 16)->default('queued');
            $table->string('cancel_reason', 255)->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ready_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->unique('dine_order_item_id');
            $table->unique('transaction_detail_id');
            $table->index(['kitchen_ticket_id', 'status']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_ticket_items');
    }
};
```

- [ ] **Step 4: Create the five models**

`app/Models/KitchenStation.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KitchenStation extends Model
{
    use HasFactory;

    protected $fillable = [
        'outlet_id',
        'name',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'outlet_id' => 'integer',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'kitchen_station_categories')
            ->withPivot('outlet_id')
            ->withTimestamps();
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'kitchen_station_user')->withTimestamps();
    }

    public function productOverrides(): HasMany
    {
        return $this->hasMany(ProductKitchenStationOverride::class);
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(KitchenTicket::class);
    }
}
```

`app/Models/KitchenStationCategory.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KitchenStationCategory extends Model
{
    use HasFactory;

    protected $fillable = [
        'kitchen_station_id',
        'category_id',
        'outlet_id',
    ];

    protected $casts = [
        'kitchen_station_id' => 'integer',
        'category_id' => 'integer',
        'outlet_id' => 'integer',
    ];

    public function station(): BelongsTo
    {
        return $this->belongsTo(KitchenStation::class, 'kitchen_station_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
```

`app/Models/ProductKitchenStationOverride.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductKitchenStationOverride extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'kitchen_station_id',
        'outlet_id',
    ];

    protected $casts = [
        'product_id' => 'integer',
        'kitchen_station_id' => 'integer',
        'outlet_id' => 'integer',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function station(): BelongsTo
    {
        return $this->belongsTo(KitchenStation::class, 'kitchen_station_id');
    }
}
```

`app/Models/KitchenTicket.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class KitchenTicket extends Model
{
    use HasFactory;

    public const STATUS_OPEN = 'open';
    public const STATUS_READY = 'ready';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'kitchen_station_id',
        'outlet_id',
        'dine_order_id',
        'transaction_id',
        'status',
        'order_type',
        'placed_at',
        'ready_at',
        'closed_at',
    ];

    protected $attributes = [
        'status' => self::STATUS_OPEN,
    ];

    protected $casts = [
        'kitchen_station_id' => 'integer',
        'outlet_id' => 'integer',
        'dine_order_id' => 'integer',
        'transaction_id' => 'integer',
        'placed_at' => 'datetime',
        'ready_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function station(): BelongsTo
    {
        return $this->belongsTo(KitchenStation::class, 'kitchen_station_id');
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function dineOrder(): BelongsTo
    {
        return $this->belongsTo(DineOrder::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(KitchenTicketItem::class);
    }
}
```

`app/Models/KitchenTicketItem.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KitchenTicketItem extends Model
{
    use HasFactory;

    public const STATUS_QUEUED = 'queued';
    public const STATUS_COOKING = 'cooking';
    public const STATUS_READY = 'ready';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'kitchen_ticket_id',
        'dine_order_item_id',
        'transaction_detail_id',
        'product_name',
        'qty',
        'modifiers_text',
        'note',
        'status',
        'cancel_reason',
        'started_at',
        'ready_at',
        'cancelled_at',
    ];

    protected $attributes = [
        'status' => self::STATUS_QUEUED,
    ];

    protected $casts = [
        'kitchen_ticket_id' => 'integer',
        'dine_order_item_id' => 'integer',
        'transaction_detail_id' => 'integer',
        'qty' => 'integer',
        'started_at' => 'datetime',
        'ready_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(KitchenTicket::class, 'kitchen_ticket_id');
    }

    public function dineOrderItem(): BelongsTo
    {
        return $this->belongsTo(DineOrderItem::class);
    }

    public function transactionDetail(): BelongsTo
    {
        return $this->belongsTo(TransactionDetail::class);
    }

    public function isActive(): bool
    {
        return $this->status !== self::STATUS_CANCELLED;
    }
}
```

- [ ] **Step 5: Add the inverse relation on User**

Add `use Illuminate\Database\Eloquent\Relations\BelongsToMany;` to `app/Models/User.php` and this method next to the other relations:

```php
public function kitchenStations(): BelongsToMany
{
    return $this->belongsToMany(KitchenStation::class, 'kitchen_station_user')->withTimestamps();
}
```

- [ ] **Step 6: Run the schema test**

Run: `php artisan test --filter=KitchenSchemaTest`
Expected: PASS, 2 tests.

- [ ] **Step 7: Run Pint and commit**

```bash
rtk pint app/Models/KitchenStation.php app/Models/KitchenStationCategory.php app/Models/ProductKitchenStationOverride.php app/Models/KitchenTicket.php app/Models/KitchenTicketItem.php app/Models/User.php database/migrations/2026_11_25_200001_create_kitchen_stations_table.php database/migrations/2026_11_25_200002_create_kitchen_station_categories_table.php database/migrations/2026_11_25_200003_create_product_kitchen_station_overrides_table.php database/migrations/2026_11_25_200004_create_kitchen_station_user_table.php database/migrations/2026_11_25_200005_create_kitchen_tickets_table.php database/migrations/2026_11_25_200006_create_kitchen_ticket_items_table.php tests/Feature/Kitchen/KitchenSchemaTest.php
git add app/Models/KitchenStation.php app/Models/KitchenStationCategory.php app/Models/ProductKitchenStationOverride.php app/Models/KitchenTicket.php app/Models/KitchenTicketItem.php app/Models/User.php database/migrations/2026_11_25_200001_create_kitchen_stations_table.php database/migrations/2026_11_25_200002_create_kitchen_station_categories_table.php database/migrations/2026_11_25_200003_create_product_kitchen_station_overrides_table.php database/migrations/2026_11_25_200004_create_kitchen_station_user_table.php database/migrations/2026_11_25_200005_create_kitchen_tickets_table.php database/migrations/2026_11_25_200006_create_kitchen_ticket_items_table.php tests/Feature/Kitchen/KitchenSchemaTest.php
git commit -m "feat(kitchen): add kitchen station and ticket schema"
```

---

### Task 2: Routing Resolution

**Files:**
- Create: `app/Services/KitchenTicketService.php`
- Test: `tests/Feature/Kitchen/KitchenRoutingTest.php`

**Interfaces:**
- Consumes: `KitchenStation`, `KitchenStationCategory`, `ProductKitchenStationOverride`, `Product`, `AuditLogService`, `OutletAccessService`.
- Produces: `KitchenTicketService::routeFor(Product $product, ?int $outletId): ?KitchenStation`; constructor `__construct(private readonly AuditLogService $auditLogService, private readonly OutletAccessService $outletAccessService)`.

- [ ] **Step 1: Write the failing routing test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Category;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\ProductKitchenStationOverride;
use App\Services\KitchenTicketService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenRoutingTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private function product(Category $category): Product
    {
        self::$seq++;

        return Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-'.self::$seq,
            'sku' => 'KIT-'.self::$seq,
            'title' => 'Produk '.self::$seq,
            'description' => 'Test',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }

    public function test_category_mapping_routes_and_override_wins(): void
    {
        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $product = $this->product($category);

        $kitchen = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        $bar = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Bar', 'sort_order' => 2, 'is_active' => true]);

        KitchenStationCategory::create([
            'kitchen_station_id' => $kitchen->id,
            'category_id' => $category->id,
            'outlet_id' => $outlet->id,
        ]);

        $service = app(KitchenTicketService::class);
        $this->assertSame($kitchen->id, $service->routeFor($product, $outlet->id)?->id);

        ProductKitchenStationOverride::create([
            'product_id' => $product->id,
            'kitchen_station_id' => $bar->id,
            'outlet_id' => $outlet->id,
        ]);

        $this->assertSame($bar->id, $service->routeFor($product, $outlet->id)?->id);
    }

    public function test_inactive_station_and_other_outlet_do_not_route(): void
    {
        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $other = Outlet::create(['code' => 'OUT-B', 'name' => 'Outlet B', 'is_active' => true, 'is_sales_enabled' => true]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $product = $this->product($category);
        $station = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);

        KitchenStationCategory::create([
            'kitchen_station_id' => $station->id,
            'category_id' => $category->id,
            'outlet_id' => $outlet->id,
        ]);

        $service = app(KitchenTicketService::class);
        $this->assertNull($service->routeFor($product, $other->id));

        $station->update(['is_active' => false]);
        $this->assertNull($service->routeFor($product, $outlet->id));
    }

    public function test_null_outlet_matches_only_null_routing(): void
    {
        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $product = $this->product($category);
        $station = KitchenStation::create(['outlet_id' => null, 'name' => 'Legacy', 'sort_order' => 1, 'is_active' => true]);

        KitchenStationCategory::create([
            'kitchen_station_id' => $station->id,
            'category_id' => $category->id,
            'outlet_id' => null,
        ]);

        $service = app(KitchenTicketService::class);
        $this->assertNull($service->routeFor($product, $outlet->id));
        $this->assertSame($station->id, $service->routeFor($product, null)?->id);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenRoutingTest`
Expected: FAIL with `Target class [App\Services\KitchenTicketService] does not exist`.

- [ ] **Step 3: Create the service with routing**

```php
<?php

namespace App\Services;

use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\Product;
use App\Models\ProductKitchenStationOverride;

class KitchenTicketService
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function routeFor(Product $product, ?int $outletId): ?KitchenStation
    {
        $override = ProductKitchenStationOverride::query()
            ->with('station')
            ->where('product_id', $product->id)
            ->where('outlet_id', $outletId)
            ->whereHas('station', fn ($query) => $query->where('is_active', true))
            ->get()
            ->sortBy(fn (ProductKitchenStationOverride $row) => sprintf('%05d-%05d', $row->station->sort_order, $row->station->id))
            ->first();

        if ($override) {
            return $override->station;
        }

        if (! $product->category_id) {
            return null;
        }

        $mapping = KitchenStationCategory::query()
            ->with('station')
            ->where('category_id', $product->category_id)
            ->where('outlet_id', $outletId)
            ->whereHas('station', fn ($query) => $query->where('is_active', true))
            ->get()
            ->sortBy(fn (KitchenStationCategory $row) => sprintf('%05d-%05d', $row->station->sort_order, $row->station->id))
            ->first();

        return $mapping?->station;
    }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenRoutingTest`
Expected: PASS, 3 tests.

- [ ] **Step 5: Run Pint and commit**

```bash
rtk pint app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenRoutingTest.php
git add app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenRoutingTest.php
git commit -m "feat(kitchen): resolve products to kitchen stations"
```

---

### Task 3: Ticket Creation and Item Snapshots

**Files:**
- Modify: `app/Services/KitchenTicketService.php`
- Test: `tests/Feature/Kitchen/KitchenTicketCreationTest.php`

**Interfaces:**
- Consumes: `KitchenTicketService::routeFor()`, `KitchenTicket`, `KitchenTicketItem`, `DineOrder`, `Transaction`, `Setting`.
- Produces: `createForDineOrder(DineOrder $order, ?int $outletId = null): void`; `createForTransaction(Transaction $transaction): void`.

- [ ] **Step 1: Write the failing creation test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\AuditLog;
use App\Models\Category;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DineOrderItemModifier;
use App\Models\DiningTable;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Setting;
use App\Services\KitchenTicketService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenTicketCreationTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private Outlet $outlet;
    private Category $category;
    private KitchenStation $station;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $this->station = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        KitchenStationCategory::create([
            'kitchen_station_id' => $this->station->id,
            'category_id' => $this->category->id,
            'outlet_id' => $this->outlet->id,
        ]);

        self::$seq++;
        $this->product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-'.self::$seq,
            'sku' => 'KIT-'.self::$seq,
            'title' => 'Nasi Goreng',
            'description' => 'Test',
            'category_id' => $this->category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
    }

    private function dineOrder(Product $product, string $note = 'Tanpa bawang'): DineOrder
    {
        $table = DiningTable::create(['name' => 'Meja 1', 'is_active' => true, 'capacity' => 4, 'sort_order' => 0]);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'status' => DineOrder::STATUS_SUBMITTED,
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'subtotal' => 20000,
            'item_count' => 2,
        ]);

        $item = DineOrderItem::create([
            'dine_order_id' => $order->id,
            'product_id' => $product->id,
            'qty' => 2,
            'price' => 10000,
            'note' => $note,
        ]);

        DineOrderItemModifier::create([
            'dine_order_item_id' => $item->id,
            'modifier_id' => null,
            'modifier_group_id' => null,
            'group_name' => 'Pedas',
            'name' => 'Extra Pedas',
            'price_delta' => 0,
        ]);

        return $order->fresh(['items.product', 'items.modifiers']);
    }

    public function test_dine_order_creates_one_ticket_per_station_with_snapshots(): void
    {
        $order = $this->dineOrder($this->product);

        app(KitchenTicketService::class)->createForDineOrder($order, $this->outlet->id);

        $ticket = KitchenTicket::where('dine_order_id', $order->id)->firstOrFail();
        $this->assertSame($this->station->id, $ticket->kitchen_station_id);
        $this->assertSame('dine_in', $ticket->order_type);
        $this->assertSame(KitchenTicket::STATUS_OPEN, $ticket->status);

        $item = KitchenTicketItem::where('dine_order_item_id', $order->items->first()->id)->firstOrFail();
        $this->assertSame('Nasi Goreng', $item->product_name);
        $this->assertSame(2, $item->qty);
        $this->assertSame('Extra Pedas', $item->modifiers_text);
        $this->assertSame('Tanpa bawang', $item->note);
        $this->assertSame(KitchenTicketItem::STATUS_QUEUED, $item->status);
    }

    public function test_creation_is_idempotent_and_skips_unmapped_products(): void
    {
        $order = $this->dineOrder($this->product);
        $service = app(KitchenTicketService::class);

        $service->createForDineOrder($order, $this->outlet->id);
        $service->createForDineOrder($order, $this->outlet->id);

        $this->assertSame(1, KitchenTicket::where('dine_order_id', $order->id)->count());
        $this->assertSame(1, KitchenTicketItem::where('dine_order_item_id', $order->items->first()->id)->count());

        $otherCategory = Category::create(['name' => 'Lainnya', 'image' => 'categories/y.jpg', 'description' => 'Lainnya']);
        self::$seq++;
        $otherProduct = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-'.self::$seq,
            'sku' => 'KIT-'.self::$seq,
            'title' => 'Produk Tanpa Station',
            'description' => 'Test',
            'category_id' => $otherCategory->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);

        $otherOrder = $this->dineOrder($otherProduct);
        $service->createForDineOrder($otherOrder, $this->outlet->id);

        $this->assertSame(0, KitchenTicket::where('dine_order_id', $otherOrder->id)->count());
        $this->assertTrue(AuditLog::where('event', 'kitchen.ticket_skipped')->exists());
    }

    public function test_disabled_kitchen_creates_no_ticket(): void
    {
        Setting::set('kitchen_enabled', '0');
        $order = $this->dineOrder($this->product);

        app(KitchenTicketService::class)->createForDineOrder($order, $this->outlet->id);

        $this->assertSame(0, KitchenTicket::where('dine_order_id', $order->id)->count());
        Setting::set('kitchen_enabled', '1');
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenTicketCreationTest`
Expected: FAIL because `createForDineOrder` does not exist.

- [ ] **Step 3: Extend the service with creation**

Add imports:

```php
use App\Models\DineOrder;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Setting;
use App\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
```

Append these methods before the closing class brace:

```php
    public function createForDineOrder(DineOrder $order, ?int $outletId = null): void
    {
        if (! Setting::getBool('kitchen_enabled', true)) {
            return;
        }

        $order->loadMissing([
            'items.product',
            'items.modifiers',
            'session.table.area',
            'table.area',
        ]);

        $resolvedOutletId = $order->session?->table?->area?->outlet_id
            ?? $order->table?->area?->outlet_id
            ?? $outletId;

        $groups = [];

        foreach ($order->items as $item) {
            if ($item->isVoided() || ! $item->product) {
                continue;
            }

            $station = $this->routeFor($item->product, $resolvedOutletId);

            if (! $station) {
                $this->auditLogService->log(
                    'kitchen.ticket_skipped',
                    'kitchen',
                    $item->product,
                    'Item tidak memiliki station dapur.',
                    null,
                    null,
                    [
                        'product_id' => $item->product_id,
                        'outlet_id' => $resolvedOutletId,
                        'source' => 'dine_order',
                        'source_id' => $order->id,
                    ],
                );

                continue;
            }

            $groups[$station->id]['station'] = $station;
            $groups[$station->id]['items'][] = $item;
        }

        foreach ($groups as $stationId => $group) {
            $ticket = KitchenTicket::firstOrCreate(
                [
                    'dine_order_id' => $order->id,
                    'kitchen_station_id' => $stationId,
                ],
                [
                    'outlet_id' => $resolvedOutletId,
                    'transaction_id' => null,
                    'status' => KitchenTicket::STATUS_OPEN,
                    'order_type' => 'dine_in',
                    'placed_at' => now(),
                ],
            );

            foreach ($group['items'] as $item) {
                KitchenTicketItem::firstOrCreate(
                    ['dine_order_item_id' => $item->id],
                    [
                        'kitchen_ticket_id' => $ticket->id,
                        'transaction_detail_id' => null,
                        'product_name' => Str::limit($item->product->title, 150, ''),
                        'qty' => (int) $item->qty,
                        'modifiers_text' => $this->modifiersText($item->modifiers),
                        'note' => $item->note ? Str::limit($item->note, 255, '') : null,
                        'status' => KitchenTicketItem::STATUS_QUEUED,
                    ],
                );
            }
        }
    }

    public function createForTransaction(Transaction $transaction): void
    {
        if (! Setting::getBool('kitchen_enabled', true)) {
            return;
        }

        if (! in_array($transaction->order_type, ['takeaway', 'delivery'], true)) {
            return;
        }

        $transaction->loadMissing(['details.product', 'details.modifiers', 'warehouse.outlet']);

        $outletId = $transaction->warehouse?->outlet_id;
        $groups = [];

        foreach ($transaction->details as $detail) {
            if (! $detail->product) {
                continue;
            }

            $station = $this->routeFor($detail->product, $outletId);

            if (! $station) {
                $this->auditLogService->log(
                    'kitchen.ticket_skipped',
                    'kitchen',
                    $detail->product,
                    'Item tidak memiliki station dapur.',
                    null,
                    null,
                    [
                        'product_id' => $detail->product_id,
                        'outlet_id' => $outletId,
                        'source' => 'transaction',
                        'source_id' => $transaction->id,
                    ],
                );

                continue;
            }

            $groups[$station->id]['station'] = $station;
            $groups[$station->id]['items'][] = $detail;
        }

        foreach ($groups as $stationId => $group) {
            $ticket = KitchenTicket::firstOrCreate(
                [
                    'transaction_id' => $transaction->id,
                    'kitchen_station_id' => $stationId,
                ],
                [
                    'dine_order_id' => null,
                    'outlet_id' => $outletId,
                    'status' => KitchenTicket::STATUS_OPEN,
                    'order_type' => $transaction->order_type,
                    'placed_at' => now(),
                ],
            );

            foreach ($group['items'] as $detail) {
                KitchenTicketItem::firstOrCreate(
                    ['transaction_detail_id' => $detail->id],
                    [
                        'kitchen_ticket_id' => $ticket->id,
                        'dine_order_item_id' => null,
                        'product_name' => Str::limit($detail->product->title, 150, ''),
                        'qty' => (int) $detail->qty,
                        'modifiers_text' => $this->modifiersText($detail->modifiers),
                        'note' => $detail->note ? Str::limit($detail->note, 255, '') : null,
                        'status' => KitchenTicketItem::STATUS_QUEUED,
                    ],
                );
            }
        }
    }

    private function modifiersText(Collection $modifiers): ?string
    {
        $text = $modifiers->pluck('name')->filter()->implode(', ');

        return $text === '' ? null : Str::limit($text, 500, '');
    }
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenTicketCreationTest`
Expected: PASS, 3 tests.

- [ ] **Step 5: Run Pint and commit**

```bash
rtk pint app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenTicketCreationTest.php
git add app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenTicketCreationTest.php
git commit -m "feat(kitchen): create kitchen tickets and item snapshots"
```

---

### Task 4: Status Transitions, Board Access, and Cancellation

**Files:**
- Modify: `app/Services/KitchenTicketService.php`
- Test: `tests/Feature/Kitchen/KitchenStatusTest.php`
- Test: `tests/Feature/Kitchen/KitchenBoardServiceTest.php`

**Interfaces:**
- Consumes: Task 1 models, `AuditLogService`, `OutletAccessService`, `User`.
- Produces: `updateItemStatus(KitchenTicketItem $item, string $status, User $user): KitchenTicketItem`; `markTicketCooking(KitchenTicket $ticket, User $user): KitchenTicket`; `markTicketReady(KitchenTicket $ticket, User $user): KitchenTicket`; `clearTicket(KitchenTicket $ticket, User $user): KitchenTicket`; `cancelForDineOrderItem(DineOrderItem $item, string $reason, int $userId): void`; `boardFor(User $user, ?int $stationId = null): Collection`; `stationsFor(User $user): Collection`; `userCanAccessStation(User $user, KitchenStation $station): bool`.

- [ ] **Step 1: Write the failing status test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Category;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DiningTable;
use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Permission;
use App\Models\Product;
use App\Models\User;
use App\Services\KitchenTicketService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class KitchenStatusTest extends TestCase
{
    use RefreshDatabase;

    private Outlet $outlet;
    private KitchenStation $station;
    private User $cook;
    private KitchenTicket $ticket;
    private KitchenTicketItem $item;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['kitchen-access', 'kitchen-process', 'kitchen-manage'] as $name) {
            Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        $this->outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->station = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);

        $this->cook = User::factory()->create();
        $this->cook->givePermissionTo(['kitchen-access', 'kitchen-process']);
        $this->station->users()->attach($this->cook->id);

        $this->ticket = KitchenTicket::create([
            'kitchen_station_id' => $this->station->id,
            'outlet_id' => $this->outlet->id,
            'order_type' => 'dine_in',
            'status' => KitchenTicket::STATUS_OPEN,
            'placed_at' => now(),
        ]);

        $this->item = KitchenTicketItem::create([
            'kitchen_ticket_id' => $this->ticket->id,
            'product_name' => 'Nasi Goreng',
            'qty' => 1,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);
    }

    public function test_item_moves_forward_and_back_with_ticket_derivation(): void
    {
        $service = app(KitchenTicketService::class);

        $item = $service->updateItemStatus($this->item, KitchenTicketItem::STATUS_COOKING, $this->cook);
        $this->assertSame('cooking', $item->status);
        $this->assertNotNull($item->started_at);
        $this->assertSame(KitchenTicket::STATUS_OPEN, $this->ticket->fresh()->status);

        $item = $service->updateItemStatus($item, KitchenTicketItem::STATUS_READY, $this->cook);
        $this->assertSame('ready', $item->status);
        $this->assertSame(KitchenTicket::STATUS_READY, $this->ticket->fresh()->status);
        $this->assertNotNull($this->ticket->fresh()->ready_at);

        $item = $service->updateItemStatus($item, KitchenTicketItem::STATUS_COOKING, $this->cook);
        $this->assertNull($item->ready_at);
        $this->assertSame(KitchenTicket::STATUS_OPEN, $this->ticket->fresh()->status);
        $this->assertNull($this->ticket->fresh()->ready_at);
    }

    public function test_invalid_transition_and_closed_ticket_are_rejected(): void
    {
        $service = app(KitchenTicketService::class);

        $this->expectException(ValidationException::class);
        $service->updateItemStatus($this->item, KitchenTicketItem::STATUS_READY, $this->cook);
    }

    public function test_bulk_actions_and_clear_require_ready(): void
    {
        $service = app(KitchenTicketService::class);

        $this->expectException(ValidationException::class);
        $service->clearTicket($this->ticket, $this->cook);
    }

    public function test_bulk_ready_then_clear_closes_ticket(): void
    {
        $service = app(KitchenTicketService::class);

        $ticket = $service->markTicketReady($this->ticket, $this->cook);
        $this->assertSame(KitchenTicket::STATUS_READY, $ticket->status);
        $this->assertSame(KitchenTicketItem::STATUS_READY, $ticket->items()->first()->status);

        $ticket = $service->clearTicket($ticket, $this->cook);
        $this->assertSame(KitchenTicket::STATUS_CLOSED, $ticket->status);
        $this->assertNotNull($ticket->closed_at);
    }

    public function test_cancelling_after_clear_keeps_closed_until_all_items_cancelled(): void
    {
        $service = app(KitchenTicketService::class);

        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => uniqid('KIT-'),
            'sku' => uniqid('KIT-'),
            'title' => 'Nasi Goreng',
            'description' => 'Test',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
        $table = DiningTable::create(['name' => 'Meja 1', 'is_active' => true, 'capacity' => 4, 'sort_order' => 0]);
        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'status' => DineOrder::STATUS_SUBMITTED,
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'subtotal' => 20000,
            'item_count' => 2,
        ]);

        $firstSource = DineOrderItem::create([
            'dine_order_id' => $order->id,
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 10000,
        ]);
        $secondSource = DineOrderItem::create([
            'dine_order_id' => $order->id,
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 10000,
        ]);
        $this->item->update(['dine_order_item_id' => $firstSource->id]);

        $second = KitchenTicketItem::create([
            'kitchen_ticket_id' => $this->ticket->id,
            'dine_order_item_id' => $secondSource->id,
            'product_name' => 'Es Teh',
            'qty' => 1,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);

        $ticket = $service->markTicketReady($this->ticket, $this->cook);
        $ticket = $service->clearTicket($ticket, $this->cook);

        $service->cancelForDineOrderItem($firstSource, 'Salah input', $this->cook->id);
        $this->assertSame(KitchenTicket::STATUS_CLOSED, $ticket->fresh()->status);

        $service->cancelForDineOrderItem($secondSource, 'Salah input', $this->cook->id);
        $this->assertSame(KitchenTicket::STATUS_CANCELLED, $ticket->fresh()->status);
    }
}
```

- [ ] **Step 2: Write the failing board/access test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Permission;
use App\Models\User;
use App\Services\KitchenTicketService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class KitchenBoardServiceTest extends TestCase
{
    use RefreshDatabase;

    private Outlet $outlet;
    private KitchenStation $hot;
    private KitchenStation $bar;
    private User $cook;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['kitchen-access', 'kitchen-process', 'kitchen-manage'] as $name) {
            Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        $this->outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->hot = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        $this->bar = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Bar', 'sort_order' => 2, 'is_active' => true]);

        $this->cook = User::factory()->create();
        $this->cook->givePermissionTo(['kitchen-access', 'kitchen-process']);
        $this->hot->users()->attach($this->cook->id);
    }

    private function ticket(KitchenStation $station, string $status = KitchenTicket::STATUS_OPEN): KitchenTicket
    {
        $ticket = KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'outlet_id' => $this->outlet->id,
            'order_type' => 'dine_in',
            'status' => $status,
            'placed_at' => now(),
        ]);

        KitchenTicketItem::create([
            'kitchen_ticket_id' => $ticket->id,
            'product_name' => 'Item',
            'qty' => 1,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);

        return $ticket;
    }

    public function test_board_filters_by_assignment_and_status(): void
    {
        $open = $this->ticket($this->hot);
        $this->ticket($this->bar);
        $this->ticket($this->hot, KitchenTicket::STATUS_CLOSED);

        $tickets = app(KitchenTicketService::class)->boardFor($this->cook);

        $this->assertCount(1, $tickets);
        $this->assertSame($open->id, $tickets->first()->id);
        $this->assertCount(1, app(KitchenTicketService::class)->stationsFor($this->cook));
    }

    public function test_manager_can_access_all_outlet_stations(): void
    {
        $manager = User::factory()->create();
        $manager->givePermissionTo(['kitchen-access', 'kitchen-manage']);
        $manager->outlets()->attach($this->outlet->id);

        $service = app(KitchenTicketService::class);
        $this->assertTrue($service->userCanAccessStation($manager, $this->bar));
        $this->assertCount(2, $service->stationsFor($manager));
    }

    public function test_other_kitchen_user_cannot_select_station(): void
    {
        $other = User::factory()->create();
        $other->givePermissionTo(['kitchen-access', 'kitchen-process']);

        $service = app(KitchenTicketService::class);
        $this->assertFalse($service->userCanAccessStation($other, $this->hot));

        $this->expectException(HttpException::class);
        $service->boardFor($other, $this->hot->id);
    }
}
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `php artisan test --filter='KitchenStatusTest|KitchenBoardServiceTest'`
Expected: FAIL because the methods are missing.

- [ ] **Step 4: Extend the service**

Add imports (do not repeat imports already added in Tasks 2–3):

```php
use App\Models\DineOrderItem;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
```

Add these methods before `modifiersText`:

```php
    public function stationsFor(User $user): Collection
    {
        if ($user->hasRole('super-admin')) {
            return KitchenStation::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();
        }

        if ($user->can('kitchen-manage')) {
            $outletIds = $this->outletAccessService->accessibleOutlets($user)->pluck('id');

            return KitchenStation::query()
                ->where(fn ($query) => $query->whereNull('outlet_id')->orWhereIn('outlet_id', $outletIds))
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();
        }

        return $user->kitchenStations()
            ->orderBy('kitchen_stations.sort_order')
            ->orderBy('kitchen_stations.name')
            ->get();
    }

    public function userCanAccessStation(User $user, KitchenStation $station): bool
    {
        if ($user->hasRole('super-admin')) {
            return true;
        }

        if ($user->can('kitchen-manage')) {
            if ($station->outlet_id === null) {
                return true;
            }

            return $this->outletAccessService->accessibleOutlets($user)->contains('id', $station->outlet_id);
        }

        return $station->users()->whereKey($user->id)->exists();
    }

    public function boardFor(User $user, ?int $stationId = null): Collection
    {
        $query = KitchenTicket::query()
            ->with(['station', 'items', 'dineOrder.session.table'])
            ->whereIn('status', [KitchenTicket::STATUS_OPEN, KitchenTicket::STATUS_READY]);

        if ($stationId !== null) {
            $station = KitchenStation::query()->findOrFail($stationId);

            abort_unless($this->userCanAccessStation($user, $station), 403);

            $query->where('kitchen_station_id', $station->id);
        } else {
            $query->whereIn('kitchen_station_id', $this->stationsFor($user)->pluck('id'));
        }

        return $query->orderBy('placed_at')->get();
    }

    public function updateItemStatus(KitchenTicketItem $item, string $status, User $user): KitchenTicketItem
    {
        return DB::transaction(function () use ($item, $status, $user) {
            $locked = KitchenTicketItem::query()
                ->with('ticket.station')
                ->whereKey($item->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($this->userCanAccessStation($user, $locked->ticket->station), 403);
            $this->assertTicketEditable($locked->ticket);
            $this->applyItemStatus($locked, $status);
            $this->recomputeTicket($locked->ticket);

            return $locked->fresh(['ticket']);
        });
    }

    public function markTicketCooking(KitchenTicket $ticket, User $user): KitchenTicket
    {
        return DB::transaction(function () use ($ticket, $user) {
            $locked = KitchenTicket::query()->with('station')->whereKey($ticket->id)->lockForUpdate()->firstOrFail();
            abort_unless($this->userCanAccessStation($user, $locked->station), 403);
            $this->assertTicketEditable($locked);

            foreach ($locked->items()->where('status', KitchenTicketItem::STATUS_QUEUED)->get() as $item) {
                $item->update([
                    'status' => KitchenTicketItem::STATUS_COOKING,
                    'started_at' => $item->started_at ?? now(),
                ]);
            }

            $this->recomputeTicket($locked);

            return $locked->fresh(['items', 'station']);
        });
    }

    public function markTicketReady(KitchenTicket $ticket, User $user): KitchenTicket
    {
        return DB::transaction(function () use ($ticket, $user) {
            $locked = KitchenTicket::query()->with('station')->whereKey($ticket->id)->lockForUpdate()->firstOrFail();
            abort_unless($this->userCanAccessStation($user, $locked->station), 403);
            $this->assertTicketEditable($locked);

            foreach ($locked->items()->whereIn('status', [KitchenTicketItem::STATUS_QUEUED, KitchenTicketItem::STATUS_COOKING])->get() as $item) {
                $item->update([
                    'status' => KitchenTicketItem::STATUS_READY,
                    'started_at' => $item->started_at ?? now(),
                    'ready_at' => now(),
                ]);
            }

            $this->recomputeTicket($locked);

            return $locked->fresh(['items', 'station']);
        });
    }

    public function clearTicket(KitchenTicket $ticket, User $user): KitchenTicket
    {
        return DB::transaction(function () use ($ticket, $user) {
            $locked = KitchenTicket::query()->with('station')->whereKey($ticket->id)->lockForUpdate()->firstOrFail();
            abort_unless($this->userCanAccessStation($user, $locked->station), 403);

            if ($locked->status !== KitchenTicket::STATUS_READY) {
                throw ValidationException::withMessages(['ticket' => 'Tiket hanya bisa dibersihkan setelah semua item siap.']);
            }

            $locked->update(['status' => KitchenTicket::STATUS_CLOSED, 'closed_at' => now()]);

            $this->auditLogService->log(
                'kitchen.ticket_cleared',
                'kitchen',
                $locked,
                'Tiket dapur dibersihkan.',
                null,
                ['status' => KitchenTicket::STATUS_CLOSED],
                ['user_id' => $user->id],
                $user,
            );

            return $locked->fresh(['items', 'station']);
        });
    }

    public function cancelForDineOrderItem(DineOrderItem $item, string $reason, int $userId): void
    {
        DB::transaction(function () use ($item, $reason, $userId) {
            $ticketItem = KitchenTicketItem::query()
                ->with('ticket.station')
                ->where('dine_order_item_id', $item->id)
                ->lockForUpdate()
                ->first();

            if (! $ticketItem || $ticketItem->status === KitchenTicketItem::STATUS_CANCELLED) {
                return;
            }

            $wasClosed = $ticketItem->ticket->status === KitchenTicket::STATUS_CLOSED;

            $ticketItem->update([
                'status' => KitchenTicketItem::STATUS_CANCELLED,
                'cancel_reason' => Str::limit(trim($reason), 255, ''),
                'cancelled_at' => now(),
            ]);

            if ($wasClosed) {
                $remaining = $ticketItem->ticket->items()->where('status', '!=', KitchenTicketItem::STATUS_CANCELLED)->exists();

                if (! $remaining) {
                    $ticketItem->ticket->update(['status' => KitchenTicket::STATUS_CANCELLED]);
                }
            } else {
                $this->recomputeTicket($ticketItem->ticket);
            }

            $this->auditLogService->log(
                'kitchen.ticket_item_cancelled',
                'kitchen',
                $ticketItem,
                'Item dapur dibatalkan.',
                null,
                ['reason' => $reason],
                ['user_id' => $userId, 'ticket_id' => $ticketItem->kitchen_ticket_id],
            );
        });
    }

    private function applyItemStatus(KitchenTicketItem $item, string $status): void
    {
        $allowed = [
            KitchenTicketItem::STATUS_QUEUED => [KitchenTicketItem::STATUS_COOKING],
            KitchenTicketItem::STATUS_COOKING => [KitchenTicketItem::STATUS_READY, KitchenTicketItem::STATUS_QUEUED],
            KitchenTicketItem::STATUS_READY => [KitchenTicketItem::STATUS_COOKING],
            KitchenTicketItem::STATUS_CANCELLED => [],
        ];

        if (! in_array($status, $allowed[$item->status] ?? [], true)) {
            throw ValidationException::withMessages(['status' => 'Perubahan status item tidak valid.']);
        }

        $attributes = ['status' => $status];

        if ($status === KitchenTicketItem::STATUS_COOKING) {
            $attributes['started_at'] = $item->started_at ?? now();
            $attributes['ready_at'] = null;
        }

        if ($status === KitchenTicketItem::STATUS_READY) {
            $attributes['ready_at'] = now();
            $attributes['started_at'] = $item->started_at ?? now();
        }

        if ($status === KitchenTicketItem::STATUS_QUEUED) {
            $attributes['started_at'] = null;
            $attributes['ready_at'] = null;
        }

        $item->update($attributes);
    }

    private function recomputeTicket(KitchenTicket $ticket): void
    {
        $items = $ticket->items()->get();
        $active = $items->where('status', '!=', KitchenTicketItem::STATUS_CANCELLED);

        if ($active->isEmpty()) {
            $ticket->update([
                'status' => KitchenTicket::STATUS_CANCELLED,
                'ready_at' => null,
                'closed_at' => $ticket->closed_at ?? now(),
            ]);

            return;
        }

        if ($active->every(fn (KitchenTicketItem $item) => $item->status === KitchenTicketItem::STATUS_READY)) {
            $ticket->update([
                'status' => KitchenTicket::STATUS_READY,
                'ready_at' => $ticket->ready_at ?? now(),
                'closed_at' => null,
            ]);

            return;
        }

        $ticket->update([
            'status' => KitchenTicket::STATUS_OPEN,
            'ready_at' => null,
            'closed_at' => null,
        ]);
    }

    private function assertTicketEditable(KitchenTicket $ticket): void
    {
        if (in_array($ticket->status, [KitchenTicket::STATUS_CLOSED, KitchenTicket::STATUS_CANCELLED], true)) {
            throw ValidationException::withMessages(['ticket' => 'Tiket sudah ditutup.']);
        }
    }
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `php artisan test --filter='KitchenStatusTest|KitchenBoardServiceTest'`
Expected: PASS, 8 tests.

- [ ] **Step 6: Run Pint and commit**

```bash
rtk pint app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenStatusTest.php tests/Feature/Kitchen/KitchenBoardServiceTest.php
git add app/Services/KitchenTicketService.php tests/Feature/Kitchen/KitchenStatusTest.php tests/Feature/Kitchen/KitchenBoardServiceTest.php
git commit -m "feat(kitchen): manage ticket status and board access"
```

---

### Task 5: Dine-In Integrations

**Files:**
- Modify: `app/Services/DineOrderService.php`
- Modify: `app/Services/DineStaffOrderService.php`
- Modify: `app/Services/DineBillService.php`
- Test: `tests/Feature/Kitchen/KitchenDineOrderTicketTest.php`
- Test: `tests/Feature/Kitchen/KitchenStaffRoundTest.php`
- Test: `tests/Feature/Kitchen/KitchenVoidTest.php`

**Interfaces:**
- Consumes: `KitchenTicketService::createForDineOrder()`, `cancelForDineOrderItem()`.
- Produces: tickets from QR accept, staff round, and bill-item void. No signature changes to public methods.

- [ ] **Step 1: Write the failing accept/void test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\CashierShift;
use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DineOrder;
use App\Models\DineOrderItem;
use App\Models\DiningTable;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillService;
use App\Services\DineOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenDineOrderTicketTest extends TestCase
{
    use RefreshDatabase;

    private static int $seq = 0;

    private User $cashier;
    private Warehouse $warehouse;
    private Outlet $outlet;
    private DiningTable $table;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
        $this->actingAs($this->cashier);

        $this->outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->warehouse = Warehouse::create([
            'outlet_id' => $this->outlet->id,
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'outlet_id' => $this->outlet->id, 'is_active' => true, 'sort_order' => 0]);
        $this->table = DiningTable::create(['dine_area_id' => $area->id, 'name' => 'Meja 1', 'is_active' => true, 'capacity' => 4, 'sort_order' => 0]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $this->product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-'.++self::$seq,
            'sku' => 'KIT-'.self::$seq,
            'title' => 'Nasi Goreng',
            'description' => 'Test',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 20,
            'tax_rate' => 0,
        ]);
        $this->warehouse->products()->attach($this->product->id, ['stock' => 20]);
        $station = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        KitchenStationCategory::create([
            'kitchen_station_id' => $station->id,
            'category_id' => $category->id,
            'outlet_id' => $this->outlet->id,
        ]);
        app(CashierShiftService::class)->openShift($this->cashier, $this->cashier, 0, null, $this->warehouse->id);
    }

    private function submittedOrder(): DineOrder
    {
        $order = DineOrder::create([
            'dine_table_id' => $this->table->id,
            'status' => DineOrder::STATUS_SUBMITTED,
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'subtotal' => 20000,
            'item_count' => 2,
        ]);
        DineOrderItem::create([
            'dine_order_id' => $order->id,
            'product_id' => $this->product->id,
            'qty' => 2,
            'price' => 10000,
            'note' => 'Tanpa bawang',
        ]);

        return $order->fresh(['items']);
    }

    public function test_accept_creates_ticket_and_void_cancels_it(): void
    {
        $order = $this->submittedOrder();

        app(DineOrderService::class)->accept($order);

        $order->refresh();
        $ticket = KitchenTicket::where('dine_order_id', $order->id)->firstOrFail();
        $this->assertSame($this->outlet->id, $ticket->outlet_id);
        $this->assertSame('dine_in', $ticket->order_type);

        $ticketItem = KitchenTicketItem::where('dine_order_item_id', $order->items->first()->id)->firstOrFail();
        $this->assertSame('Nasi Goreng', $ticketItem->product_name);
        $this->assertSame('Tanpa bawang', $ticketItem->note);

        $bill = DineBill::where('dine_session_id', $order->dine_session_id)->firstOrFail();
        app(DineBillService::class)->voidItem($bill, $order->items->first(), 'Salah input', $this->cashier->id, $this->warehouse->id);

        $this->assertSame(KitchenTicketItem::STATUS_CANCELLED, $ticketItem->fresh()->status);
        $this->assertSame(KitchenTicket::STATUS_CANCELLED, $ticket->fresh()->status);
    }
}
```

- [ ] **Step 2: Write the failing staff-round test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Cart;
use App\Models\Category;
use App\Models\DineArea;
use App\Models\DineBill;
use App\Models\DiningTable;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineBillService;
use App\Services\DineSessionService;
use App\Services\DineStaffOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenStaffRoundTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_round_creates_ticket(): void
    {
        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);
        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();
        $this->actingAs($cashier);

        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $warehouse = Warehouse::create([
            'outlet_id' => $outlet->id,
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $area = DineArea::create(['name' => 'Indoor', 'outlet_id' => $outlet->id, 'is_active' => true, 'sort_order' => 0]);
        $table = DiningTable::create(['dine_area_id' => $area->id, 'name' => 'Meja 2', 'is_active' => true, 'capacity' => 4, 'sort_order' => 0]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-SR-1',
            'sku' => 'KIT-SR-1',
            'title' => 'Mie Goreng',
            'description' => 'Test',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 20,
            'tax_rate' => 0,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 20]);
        $station = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        KitchenStationCategory::create([
            'kitchen_station_id' => $station->id,
            'category_id' => $category->id,
            'outlet_id' => $outlet->id,
        ]);
        app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);

        $session = app(DineSessionService::class)->open($table, 2, null, $cashier->id);
        $bill = app(DineBillService::class)->openBillForSession($session, $cashier->id);

        Cart::create([
            'cashier_id' => $cashier->id,
            'warehouse_id' => $warehouse->id,
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 10000,
            'note' => 'Pedas',
        ]);

        app(DineStaffOrderService::class)->submit($cashier->id, $bill);

        $ticket = KitchenTicket::firstOrFail();
        $this->assertSame($station->id, $ticket->kitchen_station_id);
        $this->assertSame('Pedas', KitchenTicketItem::firstOrFail()->note);
    }
}
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `php artisan test --filter='KitchenDineOrderTicketTest|KitchenStaffRoundTest'`
Expected: FAIL because no tickets are created.

- [ ] **Step 4: Wire the three services**

`DineOrderService`: add `use App\Services\KitchenTicketService;` is unnecessary (same namespace). Add constructor parameter:

```php
private readonly KitchenTicketService $kitchenTicketService,
```

After `$this->billService->recomputeTotals($bill);` inside `accept()` add:

```php
$this->kitchenTicketService->createForDineOrder($order, $shift->warehouse?->outlet_id);
```

`DineStaffOrderService`: add the same constructor parameter, then after `$this->billService->recomputeTotals($bill);` add:

```php
$this->kitchenTicketService->createForDineOrder($order, $shift->warehouse?->outlet_id);
```

`DineBillService`: add the same constructor parameter, then after the item `voided_at` update and its audit log call add:

```php
$this->kitchenTicketService->cancelForDineOrderItem($item, $reason, $userId);
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `php artisan test --filter='KitchenDineOrderTicketTest|KitchenStaffRoundTest'`
Expected: PASS, 2 tests.

- [ ] **Step 6: Run Pint and commit**

```bash
rtk pint app/Services/DineOrderService.php app/Services/DineStaffOrderService.php app/Services/DineBillService.php tests/Feature/Kitchen/KitchenDineOrderTicketTest.php tests/Feature/Kitchen/KitchenStaffRoundTest.php
git add app/Services/DineOrderService.php app/Services/DineStaffOrderService.php app/Services/DineBillService.php tests/Feature/Kitchen/KitchenDineOrderTicketTest.php tests/Feature/Kitchen/KitchenStaffRoundTest.php
git commit -m "feat(kitchen): create tickets from dine-in rounds and cancel on void"
```

---

### Task 6: Checkout Integration

**Files:**
- Modify: `app/Services/CheckoutService.php`
- Test: `tests/Feature/Kitchen/KitchenPosTicketTest.php`

**Interfaces:**
- Consumes: `KitchenTicketService::createForTransaction(Transaction $transaction): void`.
- Produces: tickets for `takeaway`/`delivery` checkout only; no tickets for `in_store`.

- [ ] **Step 1: Write the failing checkout test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Cart;
use App\Models\Category;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Support\Checkout\CheckoutContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenPosTicketTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;
    private Warehouse $warehouse;
    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);
        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
        $this->actingAs($this->cashier);

        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->warehouse = Warehouse::create([
            'outlet_id' => $outlet->id,
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);
        $category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $this->product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-POS-1',
            'sku' => 'KIT-POS-1',
            'title' => 'Ayam Geprek',
            'description' => 'Test',
            'category_id' => $category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 20,
            'tax_rate' => 0,
        ]);
        $this->warehouse->products()->attach($this->product->id, ['stock' => 20]);
        $station = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        KitchenStationCategory::create([
            'kitchen_station_id' => $station->id,
            'category_id' => $category->id,
            'outlet_id' => $outlet->id,
        ]);
        app(CashierShiftService::class)->openShift($this->cashier, $this->cashier, 0, null, $this->warehouse->id);
    }

    private function checkout(string $orderType): void
    {
        Cart::create([
            'cashier_id' => $this->cashier->id,
            'warehouse_id' => $this->warehouse->id,
            'product_id' => $this->product->id,
            'qty' => 1,
            'price' => 10000,
        ]);

        app(CheckoutService::class)->execute(new CheckoutContext(
            userId: $this->cashier->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 0,
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: $orderType,
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 10000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        ));
    }

    public function test_takeaway_and_delivery_create_tickets_but_in_store_does_not(): void
    {
        $this->checkout('takeaway');
        $this->assertSame(1, KitchenTicket::where('order_type', 'takeaway')->count());

        $this->checkout('delivery');
        $this->assertSame(1, KitchenTicket::where('order_type', 'delivery')->count());

        $this->checkout('in_store');
        $this->assertSame(0, KitchenTicket::where('order_type', 'in_store')->count());
    }

    public function test_disabled_kitchen_creates_no_checkout_ticket(): void
    {
        Setting::set('kitchen_enabled', '0');

        $this->checkout('takeaway');

        $this->assertSame(0, KitchenTicket::count());
        Setting::set('kitchen_enabled', '1');
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenPosTicketTest`
Expected: FAIL because checkout does not create tickets.

- [ ] **Step 3: Wire CheckoutService**

Add `private readonly KitchenTicketService $kitchenTicketService` as the last constructor parameter. After `$this->processCartItems(...)` in `execute()` add:

```php
if (in_array($ctx->orderType, ['takeaway', 'delivery'], true)) {
    $this->kitchenTicketService->createForTransaction($transaction);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenPosTicketTest`
Expected: PASS, 2 tests.

- [ ] **Step 5: Run Pint and commit**

```bash
rtk pint app/Services/CheckoutService.php tests/Feature/Kitchen/KitchenPosTicketTest.php
git add app/Services/CheckoutService.php tests/Feature/Kitchen/KitchenPosTicketTest.php
git commit -m "feat(kitchen): create tickets from takeaway and delivery checkout"
```

---

### Task 7: Permissions, Kitchen Role, and Login Redirect

**Files:**
- Modify: `database/seeders/PermissionSeeder.php`
- Modify: `database/seeders/RoleSeeder.php`
- Modify: `app/Http/Controllers/Auth/AuthenticatedSessionController.php`
- Test: `tests/Feature/Kitchen/KitchenPermissionTest.php`

**Interfaces:**
- Consumes: Spatie Permission, existing seeders.
- Produces: permissions `kitchen-access`, `kitchen-process`, `kitchen-manage`; role `kitchen`; login redirect priority to `kitchen.index`.

- [ ] **Step 1: Write the failing permission test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenPermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_kitchen_role_has_kds_permissions_only(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class]);

        $cook = User::factory()->create();
        $cook->assignRole('kitchen');

        $this->assertTrue($cook->can('kitchen-access'));
        $this->assertTrue($cook->can('kitchen-process'));
        $this->assertFalse($cook->can('kitchen-manage'));
        $this->assertFalse($cook->can('dashboard-access'));
        $this->assertFalse($cook->can('transactions-access'));
    }

    public function test_manager_gets_manage_and_cashier_gets_nothing(): void
    {
        $this->seed([PermissionSeeder::class, RoleSeeder::class]);

        $manager = User::factory()->create();
        $manager->assignRole('manager');
        $this->assertTrue($manager->can('kitchen-manage'));

        $cashier = User::factory()->create();
        $cashier->assignRole('cashier');
        $this->assertFalse($cashier->can('kitchen-access'));
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenPermissionTest`
Expected: FAIL because the permissions and role do not exist.

- [ ] **Step 3: Add permissions and role**

In `PermissionSeeder`, next to the dine permissions and before the cache reset, add:

```php
$create('kitchen-access');
$create('kitchen-process');
$create('kitchen-manage');
```

In `RoleSeeder`, after the dine module roles and before the super-admin block, add:

```php
$kitchenRole = Role::firstOrCreate(['name' => 'kitchen']);
$kitchenRole->syncPermissions(Permission::whereIn('name', [
    'kitchen-access',
    'kitchen-process',
])->get());
```

In `AuthenticatedSessionController::store`, insert before `'dashboard-access' => 'dashboard',`:

```php
'kitchen-access' => 'kitchen.index',
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenPermissionTest`
Expected: PASS, 2 tests.

- [ ] **Step 5: Run Pint and commit**

```bash
rtk pint database/seeders/PermissionSeeder.php database/seeders/RoleSeeder.php app/Http/Controllers/Auth/AuthenticatedSessionController.php tests/Feature/Kitchen/KitchenPermissionTest.php
git add database/seeders/PermissionSeeder.php database/seeders/RoleSeeder.php app/Http/Controllers/Auth/AuthenticatedSessionController.php tests/Feature/Kitchen/KitchenPermissionTest.php
git commit -m "feat(kitchen): add kitchen permissions and role"
```

---

### Task 8: KDS Controller, Board JSON, and Routes

**Files:**
- Create: `app/Http/Controllers/Apps/KitchenController.php`
- Modify: `routes/web.php`
- Test: `tests/Feature/Kitchen/KitchenBoardTest.php`

**Interfaces:**
- Consumes: `KitchenTicketService::boardFor()`, `stationsFor()`, status actions, `Setting`, `AuditLogService`.
- Produces: routes `kitchen.index`, `kitchen.board`, `kitchen.items.status`, `kitchen.tickets.cooking|ready|clear`, `kitchen.settings`; JSON contract defined in the spec.

- [ ] **Step 1: Write the failing HTTP board test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Outlet;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenBoardTest extends TestCase
{
    use RefreshDatabase;

    private User $cook;
    private KitchenStation $station;
    private KitchenTicket $ticket;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class]);

        $outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->station = KitchenStation::create(['outlet_id' => $outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);

        $this->cook = User::factory()->create();
        $this->cook->assignRole('kitchen');
        $this->station->users()->attach($this->cook->id);

        $this->ticket = KitchenTicket::create([
            'kitchen_station_id' => $this->station->id,
            'outlet_id' => $outlet->id,
            'order_type' => 'dine_in',
            'status' => KitchenTicket::STATUS_OPEN,
            'placed_at' => now(),
        ]);
        KitchenTicketItem::create([
            'kitchen_ticket_id' => $this->ticket->id,
            'product_name' => 'Nasi Goreng',
            'qty' => 1,
            'status' => KitchenTicketItem::STATUS_QUEUED,
        ]);
    }

    public function test_kds_page_and_board_json(): void
    {
        $this->actingAs($this->cook)->get(route('kitchen.index'))->assertOk();

        $response = $this->actingAs($this->cook)->getJson(route('kitchen.board'));

        $response->assertOk()
            ->assertJsonPath('enabled', true)
            ->assertJsonPath('tickets.0.id', $this->ticket->id)
            ->assertJsonPath('tickets.0.items.0.product_name', 'Nasi Goreng')
            ->assertJsonMissingPath('tickets.0.price');
    }

    public function test_item_status_action_returns_updated_ticket(): void
    {
        $item = $this->ticket->items()->firstOrFail();

        $this->actingAs($this->cook)
            ->patchJson(route('kitchen.items.status', $item), ['status' => KitchenTicketItem::STATUS_COOKING])
            ->assertOk()
            ->assertJsonPath('ticket.items.0.status', KitchenTicketItem::STATUS_COOKING);
    }

    public function test_unassigned_station_filter_is_forbidden(): void
    {
        $other = KitchenStation::create(['outlet_id' => $this->station->outlet_id, 'name' => 'Bar', 'sort_order' => 2, 'is_active' => true]);

        $this->actingAs($this->cook)
            ->getJson(route('kitchen.board', ['station' => $other->id]))
            ->assertForbidden();
    }

    public function test_manager_can_toggle_kitchen_enabled(): void
    {
        $manager = User::factory()->create();
        $manager->assignRole('manager');

        $this->actingAs($manager)
            ->post(route('kitchen.settings'), ['enabled' => false])
            ->assertRedirect();

        $this->assertFalse(Setting::getBool('kitchen_enabled', true));
        Setting::set('kitchen_enabled', '1');
    }

    public function test_kitchen_user_login_redirects_to_kds(): void
    {
        $user = User::factory()->create(['email' => 'cook@example.com', 'password' => bcrypt('password')]);
        $user->assignRole('kitchen');

        $this->post('/login', ['email' => 'cook@example.com', 'password' => 'password'])
            ->assertRedirect(route('kitchen.index', absolute: false));

        $this->actingAs($user)->get(route('dashboard'))->assertForbidden();
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenBoardTest`
Expected: FAIL because the routes and controller do not exist.

- [ ] **Step 3: Create the controller**

```php
<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\KitchenStation;
use App\Models\KitchenTicket;
use App\Models\KitchenTicketItem;
use App\Models\Setting;
use App\Services\AuditLogService;
use App\Services\KitchenTicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class KitchenController extends Controller
{
    public function __construct(
        private readonly KitchenTicketService $kitchenTicketService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $stations = $this->kitchenTicketService->stationsFor($user);

        return Inertia::render('Dashboard/Kitchen/Index', [
            'stations' => $stations->map(fn (KitchenStation $station) => [
                'id' => $station->id,
                'name' => $station->name,
                'is_active' => $station->is_active,
            ])->values(),
            'selectedStationId' => $request->integer('station') ?: null,
            'enabled' => Setting::getBool('kitchen_enabled', true),
            'canManage' => $user->can('kitchen-manage'),
        ]);
    }

    public function board(Request $request): JsonResponse
    {
        $stationId = $request->integer('station') ?: null;
        $tickets = $this->kitchenTicketService->boardFor($request->user(), $stationId);

        return response()->json([
            'enabled' => Setting::getBool('kitchen_enabled', true),
            'server_time' => now()->toIso8601String(),
            'tickets' => $tickets->map(fn (KitchenTicket $ticket) => $this->ticketPayload($ticket))->values(),
        ]);
    }

    public function updateItemStatus(Request $request, KitchenTicketItem $kitchenTicketItem): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:queued,cooking,ready'],
        ]);

        $item = $this->kitchenTicketService->updateItemStatus($kitchenTicketItem, $validated['status'], $request->user());
        $ticket = $item->ticket->load(['station', 'items', 'dineOrder.session.table']);

        return response()->json(['ticket' => $this->ticketPayload($ticket)]);
    }

    public function ticketCooking(Request $request, KitchenTicket $kitchenTicket): JsonResponse
    {
        $ticket = $this->kitchenTicketService->markTicketCooking($kitchenTicket, $request->user());
        $ticket->loadMissing('dineOrder.session.table');

        return response()->json(['ticket' => $this->ticketPayload($ticket)]);
    }

    public function ticketReady(Request $request, KitchenTicket $kitchenTicket): JsonResponse
    {
        $ticket = $this->kitchenTicketService->markTicketReady($kitchenTicket, $request->user());
        $ticket->loadMissing('dineOrder.session.table');

        return response()->json(['ticket' => $this->ticketPayload($ticket)]);
    }

    public function clearTicket(Request $request, KitchenTicket $kitchenTicket): JsonResponse
    {
        $ticket = $this->kitchenTicketService->clearTicket($kitchenTicket, $request->user());
        $ticket->loadMissing('dineOrder.session.table');

        return response()->json(['ticket' => $this->ticketPayload($ticket)]);
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate(['enabled' => ['required', 'boolean']]);
        $before = Setting::getBool('kitchen_enabled', true);

        Setting::set('kitchen_enabled', $validated['enabled'] ? '1' : '0', 'Kitchen display enabled');

        $this->auditLogService->log(
            'kitchen.setting_updated',
            'kitchen',
            null,
            'Pengaturan dapur diperbarui.',
            ['enabled' => $before],
            ['enabled' => $validated['enabled']],
        );

        return back()->with('success', 'Pengaturan dapur diperbarui.');
    }

    private function ticketPayload(KitchenTicket $ticket): array
    {
        return [
            'id' => $ticket->id,
            'status' => $ticket->status,
            'order_type' => $ticket->order_type,
            'table_label' => $ticket->dine_order_id ? $ticket->dineOrder?->session?->table?->name : null,
            'station' => [
                'id' => $ticket->station->id,
                'name' => $ticket->station->name,
            ],
            'placed_at' => $ticket->placed_at?->toIso8601String(),
            'ready_at' => $ticket->ready_at?->toIso8601String(),
            'items' => $ticket->items->map(fn (KitchenTicketItem $item) => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'qty' => $item->qty,
                'modifiers_text' => $item->modifiers_text,
                'note' => $item->note,
                'status' => $item->status,
                'started_at' => $item->started_at?->toIso8601String(),
                'ready_at' => $item->ready_at?->toIso8601String(),
            ])->values(),
        ];
    }
}
```

- [ ] **Step 4: Add routes**

Add `use App\Http\Controllers\Apps\KitchenController;` to the imports. Inside the dashboard group, after the dine-bill routes and before modifier routes, add:

```php
Route::get('/kitchen', [KitchenController::class, 'index'])->middleware('permission:kitchen-access')->name('kitchen.index');
Route::get('/kitchen/board', [KitchenController::class, 'board'])->middleware('permission:kitchen-access')->name('kitchen.board');
Route::patch('/kitchen/items/{kitchenTicketItem}/status', [KitchenController::class, 'updateItemStatus'])->middleware('permission:kitchen-process')->name('kitchen.items.status');
Route::post('/kitchen/tickets/{kitchenTicket}/cooking', [KitchenController::class, 'ticketCooking'])->middleware('permission:kitchen-process')->name('kitchen.tickets.cooking');
Route::post('/kitchen/tickets/{kitchenTicket}/ready', [KitchenController::class, 'ticketReady'])->middleware('permission:kitchen-process')->name('kitchen.tickets.ready');
Route::post('/kitchen/tickets/{kitchenTicket}/clear', [KitchenController::class, 'clearTicket'])->middleware('permission:kitchen-process')->name('kitchen.tickets.clear');
Route::post('/kitchen/settings', [KitchenController::class, 'updateSettings'])->middleware('permission:kitchen-manage')->name('kitchen.settings');
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenBoardTest`
Expected: PASS, 5 tests.

- [ ] **Step 6: Run Pint and commit**

```bash
rtk pint app/Http/Controllers/Apps/KitchenController.php routes/web.php tests/Feature/Kitchen/KitchenBoardTest.php
git add app/Http/Controllers/Apps/KitchenController.php routes/web.php tests/Feature/Kitchen/KitchenBoardTest.php
git commit -m "feat(kitchen): add KDS board controller and routes"
```

---

### Task 9: Station Administration Controller and Routes

**Files:**
- Create: `app/Http/Controllers/Apps/KitchenStationController.php`
- Modify: `routes/web.php`
- Test: `tests/Feature/Kitchen/KitchenStationAdminTest.php`

**Interfaces:**
- Consumes: `KitchenStation`, `KitchenStationCategory`, `ProductKitchenStationOverride`, `Category`, `Product`, `User`, `Outlet`, `AuditLogService`, `OutletAccessService`.
- Produces: routes `kitchen.stations.index|store|update|destroy`.

- [ ] **Step 1: Write the failing station admin test**

```php
<?php

namespace Tests\Feature\Kitchen;

use App\Models\Category;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\ProductKitchenStationOverride;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class KitchenStationAdminTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Outlet $outlet;
    private Category $category;
    private Product $product;
    private User $cook;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();
        $this->actingAs($this->admin);

        $this->outlet = Outlet::create(['code' => 'OUT-A', 'name' => 'Outlet A', 'is_active' => true, 'is_sales_enabled' => true]);
        $this->category = Category::create(['name' => 'Makanan', 'image' => 'categories/x.jpg', 'description' => 'Makanan']);
        $this->product = Product::create([
            'image' => 'products/test.jpg',
            'barcode' => 'KIT-ADM-1',
            'sku' => 'KIT-ADM-1',
            'title' => 'Nasi Goreng',
            'description' => 'Test',
            'category_id' => $this->category->id,
            'buy_price' => 5000,
            'sell_price' => 10000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);
        $this->cook = User::factory()->create();
        $this->cook->assignRole('kitchen');
    }

    public function test_admin_creates_station_with_mappings_and_overrides(): void
    {
        $this->post(route('kitchen.stations.store'), [
            'outlet_id' => $this->outlet->id,
            'name' => 'Hot Kitchen',
            'sort_order' => 1,
            'is_active' => true,
            'category_ids' => [$this->category->id],
            'user_ids' => [$this->cook->id],
            'product_ids' => [$this->product->id],
        ])->assertRedirect();

        $station = KitchenStation::where('name', 'Hot Kitchen')->firstOrFail();

        $this->assertDatabaseHas('kitchen_station_categories', [
            'kitchen_station_id' => $station->id,
            'category_id' => $this->category->id,
            'outlet_id' => $this->outlet->id,
        ]);
        $this->assertDatabaseHas('kitchen_station_user', [
            'kitchen_station_id' => $station->id,
            'user_id' => $this->cook->id,
        ]);
        $this->assertDatabaseHas('product_kitchen_station_overrides', [
            'product_id' => $this->product->id,
            'kitchen_station_id' => $station->id,
            'outlet_id' => $this->outlet->id,
        ]);
    }

    public function test_category_cannot_be_mapped_to_two_stations_in_same_outlet(): void
    {
        $this->post(route('kitchen.stations.store'), [
            'outlet_id' => $this->outlet->id,
            'name' => 'Hot Kitchen',
            'category_ids' => [$this->category->id],
        ])->assertRedirect();

        $this->post(route('kitchen.stations.store'), [
            'outlet_id' => $this->outlet->id,
            'name' => 'Second Kitchen',
            'category_ids' => [$this->category->id],
        ])->assertSessionHasErrors('category_ids');
    }

    public function test_station_with_tickets_cannot_be_deleted(): void
    {
        $station = KitchenStation::create(['outlet_id' => $this->outlet->id, 'name' => 'Hot', 'sort_order' => 1, 'is_active' => true]);
        KitchenTicket::create([
            'kitchen_station_id' => $station->id,
            'outlet_id' => $this->outlet->id,
            'order_type' => 'takeaway',
            'status' => KitchenTicket::STATUS_OPEN,
            'placed_at' => now(),
        ]);

        $this->delete(route('kitchen.stations.destroy', $station))->assertSessionHas('error');
        $this->assertDatabaseHas('kitchen_stations', ['id' => $station->id]);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=KitchenStationAdminTest`
Expected: FAIL because the routes/controller do not exist.

- [ ] **Step 3: Create the controller**

```php
<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\KitchenTicket;
use App\Models\Product;
use App\Models\ProductKitchenStationOverride;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\OutletAccessService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class KitchenStationController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $outlets = $this->outletAccessService->accessibleOutlets($user);
        $outletId = $request->integer('outlet_id') ?: $outlets->first()?->id;

        if ($outletId && ! $outlets->contains('id', $outletId)) {
            abort(403);
        }

        $stations = KitchenStation::query()
            ->with(['categories:id,name', 'users:id,name', 'productOverrides.product:id,title'])
            ->when($outletId, fn ($query) => $query->where('outlet_id', $outletId), fn ($query) => $query->whereNull('outlet_id'))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $mappedCategoryIds = $outletId
            ? KitchenStationCategory::where('outlet_id', $outletId)->pluck('category_id')
            : collect();
        $overriddenProductIds = $outletId
            ? ProductKitchenStationOverride::where('outlet_id', $outletId)->pluck('product_id')
            : collect();

        $unmappedCategories = $outletId
            ? Category::query()
                ->whereNotIn('id', $mappedCategoryIds)
                ->whereHas('products', fn ($query) => $query->where('is_active', true)->whereNotIn('id', $overriddenProductIds))
                ->orderBy('name')
                ->get(['id', 'name'])
            : collect();

        return Inertia::render('Dashboard/Kitchen/Stations/Index', [
            'outlets' => $outlets->map(fn ($outlet) => ['id' => $outlet->id, 'code' => $outlet->code, 'name' => $outlet->name])->values(),
            'stations' => $stations->map(fn (KitchenStation $station) => [
                'id' => $station->id,
                'outlet_id' => $station->outlet_id,
                'name' => $station->name,
                'sort_order' => $station->sort_order,
                'is_active' => $station->is_active,
                'category_ids' => $station->categories->pluck('id')->values(),
                'user_ids' => $station->users->pluck('id')->values(),
                'product_ids' => $station->productOverrides->pluck('product_id')->values(),
            ])->values(),
            'categories' => Category::orderBy('name')->get(['id', 'name']),
            'users' => User::permission('kitchen-access')->orderBy('name')->get(['id', 'name', 'email']),
            'products' => Product::where('is_active', true)->orderBy('title')->get(['id', 'title', 'category_id']),
            'unmappedCategories' => $unmappedCategories,
            'kitchenEnabled' => \App\Models\Setting::getBool('kitchen_enabled', true),
            'filters' => ['outlet_id' => $outletId],
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request, null);
        $station = $this->syncStation($data, null);

        $this->auditLogService->log('kitchen.station.created', 'kitchen', $station, 'Station dapur dibuat.', null, $station->toArray());

        return back()->with('success', 'Station dapur dibuat.');
    }

    public function update(Request $request, KitchenStation $kitchenStation)
    {
        $before = $kitchenStation->toArray();
        $data = $this->validated($request, $kitchenStation);
        $station = $this->syncStation($data, $kitchenStation);

        $this->auditLogService->log('kitchen.station.updated', 'kitchen', $station, 'Station dapur diperbarui.', $before, $station->toArray());

        return back()->with('success', 'Station dapur diperbarui.');
    }

    public function destroy(KitchenStation $kitchenStation)
    {
        if ($kitchenStation->tickets()->exists()) {
            return back()->with('error', 'Station memiliki tiket dapur. Nonaktifkan station sebagai gantinya.');
        }

        $this->auditLogService->log('kitchen.station.deleted', 'kitchen', $kitchenStation, 'Station dapur dihapus.', $kitchenStation->toArray());
        $kitchenStation->delete();

        return back()->with('success', 'Station dapur dihapus.');
    }

    private function validated(Request $request, ?KitchenStation $station): array
    {
        $data = $request->validate([
            'outlet_id' => ['nullable', 'integer', 'exists:outlets,id'],
            'name' => ['required', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'category_ids' => ['array'],
            'category_ids.*' => ['integer', 'exists:categories,id'],
            'user_ids' => ['array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'product_ids' => ['array'],
            'product_ids.*' => ['integer', 'exists:products,id'],
        ]);

        $outletId = $data['outlet_id'] ?? null;

        if ($outletId && ! $this->outletAccessService->accessibleOutlets($request->user())->contains('id', $outletId)) {
            abort(403);
        }

        $nameExists = KitchenStation::query()
            ->where('outlet_id', $outletId)
            ->where('name', $data['name'])
            ->when($station, fn ($query) => $query->whereKeyNot($station->id))
            ->exists();

        if ($nameExists) {
            throw ValidationException::withMessages(['name' => 'Nama station sudah dipakai pada outlet ini.']);
        }

        $categoryConflict = KitchenStationCategory::query()
            ->where('outlet_id', $outletId)
            ->whereIn('category_id', $data['category_ids'] ?? [])
            ->when($station, fn ($query) => $query->where('kitchen_station_id', '!=', $station->id))
            ->exists();

        if ($categoryConflict) {
            throw ValidationException::withMessages(['category_ids' => 'Kategori sudah dipetakan ke station lain pada outlet ini.']);
        }

        $productConflict = ProductKitchenStationOverride::query()
            ->where('outlet_id', $outletId)
            ->whereIn('product_id', $data['product_ids'] ?? [])
            ->when($station, fn ($query) => $query->where('kitchen_station_id', '!=', $station->id))
            ->exists();

        if ($productConflict) {
            throw ValidationException::withMessages(['product_ids' => 'Produk sudah di-override ke station lain pada outlet ini.']);
        }

        return $data;
    }

    private function syncStation(array $data, ?KitchenStation $station): KitchenStation
    {
        return DB::transaction(function () use ($data, $station) {
            $attributes = [
                'outlet_id' => $data['outlet_id'] ?? null,
                'name' => $data['name'],
                'sort_order' => $data['sort_order'] ?? 0,
                'is_active' => $data['is_active'] ?? true,
            ];

            if ($station) {
                $station->update($attributes);
            } else {
                $station = KitchenStation::create($attributes);
            }

            $station->categories()->syncWithPivotValues(
                $data['category_ids'] ?? [],
                ['outlet_id' => $station->outlet_id],
            );
            $station->users()->sync($data['user_ids'] ?? []);

            ProductKitchenStationOverride::where('kitchen_station_id', $station->id)->delete();

            foreach (array_unique($data['product_ids'] ?? []) as $productId) {
                ProductKitchenStationOverride::create([
                    'product_id' => $productId,
                    'kitchen_station_id' => $station->id,
                    'outlet_id' => $station->outlet_id,
                ]);
            }

            return $station->fresh(['categories', 'users', 'productOverrides']);
        });
    }
}
```

- [ ] **Step 4: Add routes**

Add `use App\Http\Controllers\Apps\KitchenStationController;`. After the KDS routes from Task 8 add:

```php
Route::get('/kitchen/stations', [KitchenStationController::class, 'index'])->middleware('permission:kitchen-manage')->name('kitchen.stations.index');
Route::post('/kitchen/stations', [KitchenStationController::class, 'store'])->middleware('permission:kitchen-manage')->name('kitchen.stations.store');
Route::patch('/kitchen/stations/{kitchenStation}', [KitchenStationController::class, 'update'])->middleware('permission:kitchen-manage')->name('kitchen.stations.update');
Route::delete('/kitchen/stations/{kitchenStation}', [KitchenStationController::class, 'destroy'])->middleware('permission:kitchen-manage')->name('kitchen.stations.destroy');
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `php artisan test --filter=KitchenStationAdminTest`
Expected: PASS, 3 tests.

- [ ] **Step 6: Run Pint and commit**

```bash
rtk pint app/Http/Controllers/Apps/KitchenStationController.php routes/web.php tests/Feature/Kitchen/KitchenStationAdminTest.php
git add app/Http/Controllers/Apps/KitchenStationController.php routes/web.php tests/Feature/Kitchen/KitchenStationAdminTest.php
git commit -m "feat(kitchen): add station administration and mappings"
```

---

### Task 10: Sidebar and Translations

**Files:**
- Modify: `resources/js/Utils/Menu.jsx`
- Modify: `resources/js/i18n/locales/id.json`
- Modify: `resources/js/i18n/locales/en.json`

**Interfaces:**
- Consumes: permissions `kitchen-access` and `kitchen-manage`; routes `kitchen.index` and `kitchen.stations.index` from Tasks 8–9.
- Produces: sidebar keys `sidebar.sections.kitchen`, `sidebar.items.kitchenBoard`, `sidebar.items.kitchenStations`.

- [ ] **Step 1: Add the kitchen sidebar section**

In `resources/js/Utils/Menu.jsx`, add `IconSettings` to the `@tabler/icons-react` import list. The existing import already contains `IconToolsKitchen2`.

Insert this object immediately after the dine-in section (the object whose title is `t("sidebar.sections.dineIn")`) and before the reports section:

```jsx
        {
            title: t("sidebar.sections.kitchen"),
            details: [
                {
                    title: t("sidebar.items.kitchenBoard"),
                    href: route("kitchen.index"),
                    icon: <IconToolsKitchen2 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["kitchen-access"]),
                },
                {
                    title: t("sidebar.items.kitchenStations"),
                    href: route("kitchen.stations.index"),
                    icon: <IconSettings size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["kitchen-manage"]),
                },
            ],
        },
```

- [ ] **Step 2: Add Indonesian translations**

In `resources/js/i18n/locales/id.json`, add `"kitchen": "Dapur",` after `"dineIn": "Dine-In",` inside `sidebar.sections`.

Add these after `"dineOrders": "Pesanan Dine-In",` inside `sidebar.items`:

```json
            "kitchenBoard": "Dapur",
            "kitchenStations": "Station Dapur",
```

- [ ] **Step 3: Add English translations**

In `resources/js/i18n/locales/en.json`, add `"kitchen": "Kitchen",` after `"dineIn": "Dine-In",` inside `sidebar.sections`.

Add these after `"dineOrders": "Dine-In Orders",` inside `sidebar.items`:

```json
            "kitchenBoard": "Kitchen Board",
            "kitchenStations": "Kitchen Stations",
```

- [ ] **Step 4: Build the frontend**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds with no missing translation or route errors.

- [ ] **Step 5: Commit**

```bash
git add resources/js/Utils/Menu.jsx resources/js/i18n/locales/id.json resources/js/i18n/locales/en.json
git commit -m "feat(kitchen): add kitchen navigation and translations"
```

---

### Task 11: Kitchen Display Board

**Files:**
- Create: `resources/js/Components/Kitchen/TicketCard.jsx`
- Create: `resources/js/Components/Kitchen/StationTabs.jsx`
- Create: `resources/js/Pages/Dashboard/Kitchen/Index.jsx`

**Interfaces:**
- Consumes: page props `{ stations, selectedStationId, enabled, canManage }` from Task 8; routes `kitchen.board`, `kitchen.items.status`, `kitchen.tickets.cooking`, `kitchen.tickets.ready`, `kitchen.tickets.clear`; board JSON `{ enabled, server_time, tickets[] }` with ticket/item fields from §5.1 of the spec.
- Produces: components `TicketCard` and `StationTabs`; KDS page at `kitchen.index`.

- [ ] **Step 1: Create `TicketCard`**

Create `resources/js/Components/Kitchen/TicketCard.jsx`:

```jsx
import React from "react";
import {
    IconArrowBackUp,
    IconCheck,
    IconClock,
    IconPlayerPlay,
    IconToolsKitchen2,
} from "@tabler/icons-react";

const ORDER_TYPE_LABELS = {
    dine_in: "Dine-in",
    takeaway: "Takeaway",
    delivery: "Delivery",
};

function elapsedLabel(iso, now) {
    if (!iso) {
        return "-";
    }

    const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

    if (minutes < 60) {
        return `${minutes} mnt`;
    }

    return `${Math.floor(minutes / 60)} jam ${minutes % 60} mnt`;
}

function ItemActions({ item, busy, onItemStatus }) {
    if (item.status === "queued") {
        return (
            <button
                type="button"
                disabled={busy}
                onClick={() => onItemStatus(item.id, "cooking")}
                className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
                <IconPlayerPlay size={14} strokeWidth={2} />
                Mulai
            </button>
        );
    }

    if (item.status === "cooking") {
        return (
            <div className="flex flex-wrap gap-1">
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => onItemStatus(item.id, "ready")}
                    className="inline-flex items-center gap-1 rounded-lg bg-success-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                    <IconCheck size={14} strokeWidth={2} />
                    Siap
                </button>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => onItemStatus(item.id, "queued")}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                    <IconArrowBackUp size={14} strokeWidth={2} />
                    Antre
                </button>
            </div>
        );
    }

    if (item.status === "ready") {
        return (
            <button
                type="button"
                disabled={busy}
                onClick={() => onItemStatus(item.id, "cooking")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
            >
                <IconArrowBackUp size={14} strokeWidth={2} />
                Masak lagi
            </button>
        );
    }

    return null;
}

export default function TicketCard({
    ticket,
    now,
    busy,
    onItemStatus,
    onTicketCooking,
    onTicketReady,
    onTicketClear,
}) {
    const activeItems = (ticket.items ?? []).filter((item) => item.status !== "cancelled");
    const hasQueued = activeItems.some((item) => item.status === "queued");
    const hasInProgress = activeItems.some((item) => ["queued", "cooking"].includes(item.status));
    const isReady = ticket.status === "ready";
    const orderLabel = ticket.table_label || ORDER_TYPE_LABELS[ticket.order_type] || ticket.order_type;

    return (
        <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <header className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-lg font-bold text-slate-900">#{ticket.id}</p>
                    <p className="text-sm font-medium text-slate-700">{orderLabel}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                    {ticket.station?.name}
                </span>
            </header>

            <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <IconClock size={14} strokeWidth={1.8} />
                <span>{elapsedLabel(ticket.placed_at, now)}</span>
            </div>

            <ul className="mt-3 space-y-2">
                {activeItems.map((item) => (
                    <li
                        key={item.id}
                        className={`rounded-lg border p-2 ${
                            item.status === "ready"
                                ? "border-success-200 bg-success-50"
                                : item.status === "cooking"
                                  ? "border-warning-200 bg-warning-50"
                                  : "border-slate-200 bg-slate-50"
                        }`}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900">
                                    <span className="text-primary-700">{item.qty}x</span> {item.product_name}
                                </p>
                                {item.modifiers_text ? (
                                    <p className="text-xs text-slate-600">{item.modifiers_text}</p>
                                ) : null}
                                {item.note ? (
                                    <p className="text-xs italic text-slate-600">Catatan: {item.note}</p>
                                ) : null}
                            </div>
                            <ItemActions item={item} busy={busy} onItemStatus={onItemStatus} />
                        </div>
                    </li>
                ))}
            </ul>

            <footer className="mt-3 flex flex-wrap gap-2">
                {hasQueued ? (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => onTicketCooking(ticket.id)}
                        className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                        Mulai semua
                    </button>
                ) : null}
                {hasInProgress ? (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => onTicketReady(ticket.id)}
                        className="rounded-lg bg-success-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                        Siap semua
                    </button>
                ) : null}
                {isReady ? (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => onTicketClear(ticket.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                    >
                        Bersihkan
                    </button>
                ) : null}
            </footer>
        </article>
    );
}
```

- [ ] **Step 2: Create `StationTabs`**

Create `resources/js/Components/Kitchen/StationTabs.jsx`:

```jsx
import React from "react";

export default function StationTabs({ stations = [], selectedStationId = null, onSelect }) {
    const buttonClass = (isActive) =>
        `shrink-0 rounded-lg border px-3 py-2 text-sm font-medium transition ${
            isActive
                ? "border-primary-600 bg-primary-600 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
        }`;

    return (
        <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => onSelect(null)} className={buttonClass(selectedStationId === null)}>
                Semua station
            </button>
            {stations.map((station) => (
                <button
                    key={station.id}
                    type="button"
                    onClick={() => onSelect(station.id)}
                    className={buttonClass(selectedStationId === station.id)}
                >
                    {station.name}
                    {station.is_active === false ? (
                        <span className="ml-1 text-xs opacity-75">(nonaktif)</span>
                    ) : null}
                </button>
            ))}
        </div>
    );
}
```

- [ ] **Step 3: Create the KDS page**

Create `resources/js/Pages/Dashboard/Kitchen/Index.jsx`:

```jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import axios from "axios";
import toast from "react-hot-toast";
import { IconRefresh, IconSettings, IconToolsKitchen2 } from "@tabler/icons-react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import StationTabs from "@/Components/Kitchen/StationTabs";
import TicketCard from "@/Components/Kitchen/TicketCard";

const POLL_INTERVAL = 5000;

const COLUMNS = [
    { key: "queued", title: "Antre" },
    { key: "cooking", title: "Dimasak" },
    { key: "ready", title: "Siap" },
];

function columnFor(ticket) {
    if (ticket.status === "ready") {
        return "ready";
    }

    if ((ticket.items ?? []).some((item) => item.status === "queued")) {
        return "queued";
    }

    return "cooking";
}

export default function Index({
    stations = [],
    selectedStationId = null,
    enabled = true,
    canManage = false,
}) {
    const [stationId, setStationId] = useState(selectedStationId);
    const [tickets, setTickets] = useState([]);
    const [boardEnabled, setBoardEnabled] = useState(enabled);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyKey, setBusyKey] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [now, setNow] = useState(() => Date.now());
    const [newCount, setNewCount] = useState(0);
    const knownIds = useRef(null);

    const fetchBoard = useCallback(async () => {
        try {
            const { data } = await axios.get(route("kitchen.board"), {
                params: stationId ? { station: stationId } : {},
            });

            const nextTickets = data.tickets ?? [];
            const nextIds = nextTickets.map((ticket) => ticket.id);

            if (knownIds.current) {
                const added = nextIds.filter((id) => !knownIds.current.has(id)).length;
                if (added > 0) {
                    setNewCount((count) => count + added);
                }
            }

            knownIds.current = new Set(nextIds);
            setTickets(nextTickets);
            setBoardEnabled(Boolean(data.enabled));
            setLastUpdated(new Date());
            setError("");
        } catch (requestError) {
            setError(requestError?.response?.data?.message ?? "Gagal memuat papan dapur.");
        } finally {
            setLoading(false);
        }
    }, [stationId]);

    useEffect(() => {
        fetchBoard();
    }, [fetchBoard]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (!document.hidden) {
                fetchBoard();
            }
        }, POLL_INTERVAL);

        const onVisibilityChange = () => {
            if (!document.hidden) {
                fetchBoard();
            }
        };

        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [fetchBoard]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (newCount === 0) {
            return undefined;
        }

        const timer = window.setTimeout(() => setNewCount(0), 10000);

        return () => window.clearTimeout(timer);
    }, [newCount]);

    const runAction = async (key, request) => {
        setBusyKey(key);

        try {
            await request();
            await fetchBoard();
            toast.success("Status diperbarui.");
        } catch (requestError) {
            toast.error(requestError?.response?.data?.message ?? "Gagal memperbarui status.");
        } finally {
            setBusyKey(null);
        }
    };

    const updateItemStatus = (itemId, status) =>
        runAction(`item-${itemId}`, () => axios.patch(route("kitchen.items.status", itemId), { status }));

    const startTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => axios.post(route("kitchen.tickets.cooking", ticketId)));

    const readyTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => axios.post(route("kitchen.tickets.ready", ticketId)));

    const clearTicket = (ticketId) =>
        runAction(`ticket-${ticketId}`, () => axios.post(route("kitchen.tickets.clear", ticketId)));

    const grouped = { queued: [], cooking: [], ready: [] };
    tickets.forEach((ticket) => grouped[columnFor(ticket)].push(ticket));

    return (
        <DashboardLayout>
            <Head title="Dapur" />

            <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Dapur</h1>
                        <p className="text-sm text-slate-600">Papan pesanan dapur diperbarui otomatis setiap 5 detik.</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {newCount > 0 ? (
                            <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                                {newCount} tiket baru
                            </span>
                        ) : null}
                        <button
                            type="button"
                            onClick={fetchBoard}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            <IconRefresh size={16} strokeWidth={1.8} />
                            Segarkan
                        </button>
                        {canManage ? (
                            <Link
                                href={route("kitchen.stations.index")}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                                <IconSettings size={16} strokeWidth={1.8} />
                                Kelola station
                            </Link>
                        ) : null}
                    </div>
                </div>

                <StationTabs stations={stations} selectedStationId={stationId} onSelect={setStationId} />

                {!boardEnabled ? (
                    <div className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-sm text-warning-800">
                        Kitchen display sedang dinonaktifkan. Tiket baru tidak dibuat sampai admin mengaktifkannya kembali.
                    </div>
                ) : null}

                {error ? (
                    <div className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-800">
                        {error}
                    </div>
                ) : null}

                {stations.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                        <IconToolsKitchen2 size={36} strokeWidth={1.5} className="mx-auto text-slate-400" />
                        <p className="mt-3 font-semibold text-slate-800">Belum ada station dapur.</p>
                        <p className="text-sm text-slate-600">
                            Hubungi admin untuk memetakan kategori menu ke station dapur.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-3">
                        {COLUMNS.map((column) => (
                            <section key={column.key} className="rounded-xl bg-slate-100 p-3">
                                <h2 className="flex items-center justify-between text-sm font-bold uppercase tracking-wide text-slate-700">
                                    {column.title}
                                    <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-600">
                                        {grouped[column.key].length}
                                    </span>
                                </h2>
                                <div className="mt-3 space-y-3">
                                    {loading && grouped[column.key].length === 0 ? (
                                        <p className="text-sm text-slate-500">Memuat...</p>
                                    ) : null}
                                    {grouped[column.key].map((ticket) => (
                                        <TicketCard
                                            key={ticket.id}
                                            ticket={ticket}
                                            now={now}
                                            busy={busyKey !== null}
                                            onItemStatus={updateItemStatus}
                                            onTicketCooking={startTicket}
                                            onTicketReady={readyTicket}
                                            onTicketClear={clearTicket}
                                        />
                                    ))}
                                    {!loading && grouped[column.key].length === 0 ? (
                                        <p className="text-sm text-slate-500">Tidak ada tiket.</p>
                                    ) : null}
                                </div>
                            </section>
                        ))}
                    </div>
                )}

                <p className="text-xs text-slate-500">
                    Terakhir diperbarui: {lastUpdated ? lastUpdated.toLocaleTimeString("id-ID") : "-"}
                </p>
            </div>
        </DashboardLayout>
    );
}
```

- [ ] **Step 4: Build the frontend**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds and emits the Kitchen page chunk.

- [ ] **Step 5: Commit**

```bash
git add resources/js/Components/Kitchen/TicketCard.jsx resources/js/Components/Kitchen/StationTabs.jsx resources/js/Pages/Dashboard/Kitchen/Index.jsx
git commit -m "feat(kitchen): add kitchen display board"
```

---

### Task 12: Station Administration Page

**Files:**
- Create: `resources/js/Pages/Dashboard/Kitchen/Stations/Index.jsx`

**Interfaces:**
- Consumes: page props `{ outlets, stations, categories, users, products, unmappedCategories, kitchenEnabled, filters }` from Task 9; routes `kitchen.stations.index|store|update|destroy` and `kitchen.settings`.
- Produces: admin page for station CRUD, category mapping, user assignment, product overrides, unmapped-category warning, and the `kitchen_enabled` toggle.

- [ ] **Step 1: Create the station administration page**

Create `resources/js/Pages/Dashboard/Kitchen/Stations/Index.jsx`:

```jsx
import React, { useEffect, useMemo, useState } from "react";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import toast from "react-hot-toast";
import {
    IconAlertTriangle,
    IconDeviceFloppy,
    IconPencil,
    IconPlus,
    IconSearch,
    IconToolsKitchen2,
    IconTrash,
} from "@tabler/icons-react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import Button from "@/Components/Dashboard/Button";
import Input from "@/Components/Dashboard/Input";
import Modal from "@/Components/Dashboard/Modal";

function Checklist({ items, selected, onToggle, emptyLabel }) {
    if (items.length === 0) {
        return <p className="text-sm text-slate-500">{emptyLabel}</p>;
    }

    return (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
            {items.map((item) => (
                <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50">
                    <input
                        type="checkbox"
                        checked={selected.includes(item.id)}
                        onChange={() => onToggle(item.id)}
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-slate-700">{item.label}</span>
                </label>
            ))}
        </div>
    );
}

const emptyForm = (outletId) => ({
    outlet_id: outletId ?? "",
    name: "",
    sort_order: 0,
    is_active: true,
    category_ids: [],
    user_ids: [],
    product_ids: [],
});

export default function Index({
    outlets = [],
    stations = [],
    categories = [],
    users = [],
    products = [],
    unmappedCategories = [],
    kitchenEnabled = true,
    filters = {},
}) {
    const { flash } = usePage().props;
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [productSearch, setProductSearch] = useState("");
    const defaultOutletId = filters?.outlet_id ?? outlets[0]?.id ?? null;

    const form = useForm(emptyForm(defaultOutletId));

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    const categoryItems = useMemo(
        () => categories.map((category) => ({ id: category.id, label: category.name })),
        [categories],
    );

    const userItems = useMemo(
        () => users.map((user) => ({ id: user.id, label: `${user.name} (${user.email})` })),
        [users],
    );

    const productItems = useMemo(() => {
        const needle = productSearch.trim().toLowerCase();

        return products
            .filter((product) => !needle || product.title.toLowerCase().includes(needle))
            .slice(0, 100)
            .map((product) => ({ id: product.id, label: product.title }));
    }, [productSearch, products]);

    const openCreate = () => {
        setEditing(null);
        form.setData(emptyForm(defaultOutletId));
        form.clearErrors();
        setProductSearch("");
        setModalOpen(true);
    };

    const openEdit = (station) => {
        setEditing(station);
        form.setData({
            outlet_id: station.outlet_id ?? "",
            name: station.name,
            sort_order: station.sort_order ?? 0,
            is_active: Boolean(station.is_active),
            category_ids: station.category_ids ?? [],
            user_ids: station.user_ids ?? [],
            product_ids: station.product_ids ?? [],
        });
        form.clearErrors();
        setProductSearch("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }

        setModalOpen(false);
        setEditing(null);
        form.clearErrors();
    };

    const toggleArray = (field, id) => {
        const current = form.data[field] ?? [];
        form.setData(
            field,
            current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
        );
    };

    const submit = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditing(null);
            },
        };

        if (editing) {
            form.patch(route("kitchen.stations.update", editing.id), options);
            return;
        }

        form.post(route("kitchen.stations.store"), options);
    };

    const destroy = (station) => {
        if (!window.confirm(`Hapus station "${station.name}"?`)) {
            return;
        }

        router.delete(route("kitchen.stations.destroy", station.id), { preserveScroll: true });
    };

    const changeOutlet = (event) => {
        router.get(
            route("kitchen.stations.index"),
            event.target.value ? { outlet_id: event.target.value } : {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const toggleKitchen = () => {
        router.post(
            route("kitchen.settings"),
            { enabled: !kitchenEnabled },
            { preserveScroll: true },
        );
    };

    return (
        <DashboardLayout>
            <Head title="Station Dapur" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Station Dapur</h1>
                        <p className="text-sm text-slate-600">
                            Petakan kategori dan produk ke station, lalu tugaskan pengguna dapur.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleKitchen}
                            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                                kitchenEnabled
                                    ? "border-success-300 bg-success-50 text-success-800"
                                    : "border-slate-300 bg-slate-100 text-slate-700"
                            }`}
                        >
                            Kitchen display: {kitchenEnabled ? "Aktif" : "Nonaktif"}
                        </button>
                        <Button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5">
                            <IconPlus size={16} strokeWidth={2} />
                            Tambah station
                        </Button>
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <label className="text-sm font-medium text-slate-700">
                        Outlet
                        <select
                            value={defaultOutletId ?? ""}
                            onChange={changeOutlet}
                            className="mt-1 block w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        >
                            <option value="">Tanpa outlet (legacy)</option>
                            {outlets.map((outlet) => (
                                <option key={outlet.id} value={outlet.id}>
                                    {outlet.name} ({outlet.code})
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {unmappedCategories.length > 0 ? (
                    <div className="rounded-xl border border-warning-200 bg-warning-50 p-4">
                        <div className="flex items-start gap-2">
                            <IconAlertTriangle size={18} strokeWidth={1.8} className="mt-0.5 text-warning-700" />
                            <div>
                                <p className="text-sm font-semibold text-warning-900">
                                    Kategori belum dipetakan di outlet ini
                                </p>
                                <p className="mt-1 text-sm text-warning-800">
                                    {unmappedCategories.map((category) => category.name).join(", ")}
                                </p>
                                <p className="mt-1 text-xs text-warning-700">
                                    Produk aktif pada kategori ini tidak akan muncul di KDS sampai dipetakan.
                                </p>
                            </div>
                        </div>
                    </div>
                ) : null}

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <tr>
                                <th className="px-4 py-3">Station</th>
                                <th className="px-4 py-3">Kategori</th>
                                <th className="px-4 py-3">Pengguna</th>
                                <th className="px-4 py-3">Override produk</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {stations.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                        Belum ada station untuk outlet ini.
                                    </td>
                                </tr>
                            ) : (
                                stations.map((station) => (
                                    <tr key={station.id}>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2 font-semibold text-slate-900">
                                                <IconToolsKitchen2 size={16} strokeWidth={1.8} className="text-primary-600" />
                                                {station.name}
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-500">Urutan {station.sort_order}</p>
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">{station.category_ids?.length ?? 0}</td>
                                        <td className="px-4 py-3 text-slate-700">{station.user_ids?.length ?? 0}</td>
                                        <td className="px-4 py-3 text-slate-700">{station.product_ids?.length ?? 0}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                                    station.is_active
                                                        ? "bg-success-50 text-success-700"
                                                        : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {station.is_active ? "Aktif" : "Nonaktif"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(station)}
                                                    className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
                                                    aria-label={`Ubah ${station.name}`}
                                                >
                                                    <IconPencil size={16} strokeWidth={1.8} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => destroy(station)}
                                                    className="rounded-lg border border-danger-200 p-2 text-danger-600 hover:bg-danger-50"
                                                    aria-label={`Hapus ${station.name}`}
                                                >
                                                    <IconTrash size={16} strokeWidth={1.8} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal show={modalOpen} onClose={closeModal} title={editing ? "Ubah station" : "Tambah station"} maxWidth="2xl">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="text-sm font-medium text-slate-700">
                                Outlet
                                <select
                                    value={form.data.outlet_id ?? ""}
                                    onChange={(event) => form.setData("outlet_id", event.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    <option value="">Tanpa outlet (legacy)</option>
                                    {outlets.map((outlet) => (
                                        <option key={outlet.id} value={outlet.id}>
                                            {outlet.name} ({outlet.code})
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {form.errors.outlet_id ? (
                                <p className="mt-1 text-xs text-danger-600">{form.errors.outlet_id}</p>
                            ) : null}
                        </div>

                        <Input
                            type="text"
                            label="Nama station"
                            value={form.data.name}
                            onChange={(event) => form.setData("name", event.target.value)}
                            errors={form.errors.name}
                            placeholder="Hot Kitchen"
                        />

                        <Input
                            type="number"
                            label="Urutan"
                            value={form.data.sort_order}
                            onChange={(event) => form.setData("sort_order", event.target.value)}
                            errors={form.errors.sort_order}
                        />

                        <label className="flex items-center gap-2 pt-7 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={Boolean(form.data.is_active)}
                                onChange={(event) => form.setData("is_active", event.target.checked)}
                                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            Station aktif
                        </label>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <p className="mb-1 text-sm font-medium text-slate-700">Mapping kategori</p>
                            <Checklist
                                items={categoryItems}
                                selected={form.data.category_ids ?? []}
                                onToggle={(id) => toggleArray("category_ids", id)}
                                emptyLabel="Belum ada kategori."
                            />
                            {form.errors.category_ids ? (
                                <p className="mt-1 text-xs text-danger-600">{form.errors.category_ids}</p>
                            ) : null}
                        </div>

                        <div>
                            <p className="mb-1 text-sm font-medium text-slate-700">Pengguna dapur</p>
                            <Checklist
                                items={userItems}
                                selected={form.data.user_ids ?? []}
                                onToggle={(id) => toggleArray("user_ids", id)}
                                emptyLabel="Belum ada pengguna dengan akses dapur."
                            />
                            {form.errors.user_ids ? (
                                <p className="mt-1 text-xs text-danger-600">{form.errors.user_ids}</p>
                            ) : null}
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-700">Override produk</p>
                            <div className="relative">
                                <IconSearch
                                    size={15}
                                    strokeWidth={1.8}
                                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    type="search"
                                    value={productSearch}
                                    onChange={(event) => setProductSearch(event.target.value)}
                                    placeholder="Cari produk..."
                                    className="w-56 rounded-lg border border-slate-300 py-1.5 pl-7 pr-2 text-sm"
                                />
                            </div>
                        </div>
                        <Checklist
                            items={productItems}
                            selected={form.data.product_ids ?? []}
                            onToggle={(id) => toggleArray("product_ids", id)}
                            emptyLabel="Tidak ada produk yang cocok."
                        />
                        {form.errors.product_ids ? (
                            <p className="mt-1 text-xs text-danger-600">{form.errors.product_ids}</p>
                        ) : null}
                        <p className="mt-1 text-xs text-slate-500">
                            Override produk menang atas mapping kategori. Maksimal 100 produk ditampilkan; gunakan pencarian.
                        </p>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
                        >
                            Batal
                        </button>
                        <Button type="submit" disabled={form.processing} className="inline-flex items-center gap-1.5">
                            <IconDeviceFloppy size={16} strokeWidth={1.8} />
                            Simpan
                        </Button>
                    </div>
                </form>
            </Modal>
        </DashboardLayout>
    );
}
```

- [ ] **Step 2: Build the frontend**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds and emits the Kitchen Stations page chunk.

- [ ] **Step 3: Commit**

```bash
git add resources/js/Pages/Dashboard/Kitchen/Stations/Index.jsx
git commit -m "feat(kitchen): add station administration page"
```

---

### Task 13: Documentation and Full Verification

**Files:**
- Create: `docs/features/kitchen.md`
- Modify: `docs/feature-index.md`
- Modify: `docs/architecture-overview.md`
- Modify: `docs/testing-manual.md`

**Interfaces:**
- Consumes: all prior tasks; no runtime API changes.
- Produces: kitchen feature documentation and a verified full suite/build.

- [ ] **Step 1: Create `docs/features/kitchen.md`**

Create `docs/features/kitchen.md`:

```md
# Kitchen Operations (KDS)

Kitchen operations route sold items to kitchen stations, create one ticket per source round per station, and let kitchen staff move items through `queued → cooking → ready` on a polling display. The KDS never shows prices, costs, customer identity, or payment state.

## Triggers

Tickets are created inside the same database transaction as the sale:

- Dine-in QR order accepted from **Pesanan Dine-In**.
- Staff round submitted from POS to a table bill.
- POS checkout with `order_type = takeaway` or `delivery`.

Plain `in_store` checkout does not create a ticket because it belongs to the dine-in bill flow. Offline POS sales create tickets after a successful sync because the sync path calls the same checkout service.

## Routing

`KitchenTicketService::routeFor()` resolves in this order:

1. `product_kitchen_station_overrides` for the product and outlet.
2. `kitchen_station_categories` for the product category and outlet.
3. No match: the item is skipped and an audit entry `kitchen.ticket_skipped` is written.

A station must be active. Composite products route by the composite product, not by their components. There is no default station fallback.

The station admin page warns about active categories whose active products have neither a mapping nor an override in the selected outlet.

## Ticket and item status

Item statuses:

- `queued`
- `cooking`
- `ready`
- `cancelled`

Allowed transitions are `queued → cooking`, `cooking → ready`, `cooking → queued`, and `ready → cooking`. Cancellation is final.

Ticket status is derived from its items:

- Any item still `queued` or `cooking` → `open`.
- All non-cancelled items `ready` → `ready`.
- All items `cancelled` → `cancelled`.
- The kitchen clears a `ready` ticket → `closed`.

Only the kitchen closes a ticket. Payment and settlement never change a ticket.

Voiding a dine-in bill item cancels the matching ticket item. Splitting a bill does not move ticket items. Moving or merging tables does not touch tickets because the KDS reads the live table name from `order.session.table`.

## Permissions and roles

| Permission | Use |
|---|---|
| `kitchen-access` | Open the KDS and read the board. |
| `kitchen-process` | Change item status, run bulk cooking/ready, and clear a ready ticket. |
| `kitchen-manage` | Manage stations, mappings, user assignment, and the `kitchen_enabled` setting. |

The `kitchen` role has only `kitchen-access` and `kitchen-process`. It does not have `dashboard-access`, so it cannot open financial or store settings. Kitchen-only users are redirected to the KDS after login.

Manager and super-admin receive all three permissions. Cashier receives none.

## Admin

Open **Dapur → Station Dapur** (`kitchen.stations.index`) to:

- Create, edit, deactivate, and delete stations.
- Map categories to one station per outlet.
- Assign kitchen users to many stations.
- Override individual products to a station.
- Disable or enable the kitchen display.

A station with any ticket cannot be deleted; deactivate it instead. Existing tickets on an inactive station remain visible until cleared.

## Settings

`kitchen_enabled` is a global boolean with fallback `true`. When disabled, no new tickets are created and the KDS shows a disabled notice; existing tickets remain readable.

## Routes

| Method | URI | Name | Permission |
|---|---|---|---|
| GET | `/dashboard/kitchen` | `kitchen.index` | `kitchen-access` |
| GET | `/dashboard/kitchen/board` | `kitchen.board` | `kitchen-access` |
| PATCH | `/dashboard/kitchen/items/{item}/status` | `kitchen.items.status` | `kitchen-process` |
| POST | `/dashboard/kitchen/tickets/{ticket}/cooking` | `kitchen.tickets.cooking` | `kitchen-process` |
| POST | `/dashboard/kitchen/tickets/{ticket}/ready` | `kitchen.tickets.ready` | `kitchen-process` |
| POST | `/dashboard/kitchen/tickets/{ticket}/clear` | `kitchen.tickets.clear` | `kitchen-process` |
| GET | `/dashboard/kitchen/stations` | `kitchen.stations.index` | `kitchen-manage` |
| POST | `/dashboard/kitchen/stations` | `kitchen.stations.store` | `kitchen-manage` |
| PATCH | `/dashboard/kitchen/stations/{station}` | `kitchen.stations.update` | `kitchen-manage` |
| DELETE | `/dashboard/kitchen/stations/{station}` | `kitchen.stations.destroy` | `kitchen-manage` |
| POST | `/dashboard/kitchen/settings` | `kitchen.settings` | `kitchen-manage` |

## Data model

- `kitchen_stations` — outlet, name, sort order, active flag.
- `kitchen_station_categories` — one category mapping per outlet.
- `product_kitchen_station_overrides` — one product override per outlet.
- `kitchen_station_user` — kitchen user assignment.
- `kitchen_tickets` — source round, station, outlet, status, order type, timestamps.
- `kitchen_ticket_items` — product name, quantity, modifier text, note, status, cancellation reason, timestamps.

Tickets snapshot display data only. They store no money fields.

## Testing

```bash
rtk php artisan test --filter=Kitchen
rtk php artisan test
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

Manual checks:

- Map two stations and verify one ticket per station after accepting a QR order.
- Verify a POS takeaway checkout creates a ticket and an in-store checkout does not.
- Verify the KDS shows the new table name after moving a table.
- Verify voiding a bill item cancels the ticket item.
- Verify a kitchen user only sees assigned stations and cannot open `/dashboard`.
```

- [ ] **Step 2: Add the feature index row**

In `docs/feature-index.md`, under **POS & Transaksi**, add this row after the `Dine-in Sessions & Bills` row:

```md
| Kitchen Operations (KDS) | [kitchen.md](features/kitchen.md) | ✅ |
```

- [ ] **Step 3: Document the integration in the architecture overview**

In `docs/architecture-overview.md`, after the existing dine-in paragraph in **Pola Integrasi Modul** (the paragraph beginning `Dine-in separates inventory timing from revenue timing.`), add:

```md
Kitchen operations are a projection over dine-in and POS sales. `KitchenTicketService` routes each sold item through a product override or category mapping, creates one `KitchenTicket` per source round per station, and snapshots only display data on `KitchenTicketItem`. Ticket state is independent of payment and settlement: dine-in accept, staff rounds, and takeaway/delivery checkout create tickets, while voiding a bill item cancels the matching ticket item. The KDS polls `/dashboard/kitchen/board` every 5 seconds; there are no broadcasting, queue, or transaction status columns involved.
```

- [ ] **Step 4: Add the manual QA checklist**

Append to `docs/testing-manual.md`:

```md
## Kitchen Display (KDS)

- [ ] Create two active stations with different category mappings and one product override; verify the override wins.
- [ ] Accept a QR dine-in order and confirm one ticket per station, with product, quantity, modifiers, and note snapshots.
- [ ] Submit a staff round from POS to a table bill and confirm tickets appear.
- [ ] Checkout a `takeaway` sale and confirm a ticket appears; checkout a plain `in_store` sale and confirm no ticket appears.
- [ ] Move a table and confirm the KDS table label changes without creating a new ticket.
- [ ] Mark an item cooking then ready, undo it, and confirm the column and timestamps follow the allowed transitions.
- [ ] Clear a ready ticket and confirm it disappears from the board.
- [ ] Void a bill item and confirm its ticket item disappears as cancelled; voiding every item cancels the ticket.
- [ ] Log in as a `kitchen` user and confirm only assigned stations are visible and `/dashboard` is forbidden.
- [ ] Disable `kitchen_enabled` and confirm no new tickets are created while existing tickets remain readable.
- [ ] Queue an offline POS takeaway sale, reconnect, and confirm the ticket appears after sync.
```

- [ ] **Step 5: Run focused kitchen tests**

Run: `rtk php artisan test --filter=Kitchen`
Expected: PASS for all kitchen tests from Tasks 1–9.

- [ ] **Step 6: Run the full suite**

Run: `rtk php artisan test`
Expected: PASS with only the repository's pre-existing skipped test; no new failures.

- [ ] **Step 7: Run Pint on kitchen PHP files**

Run:

```bash
rtk pint app/Models/KitchenStation.php app/Models/KitchenStationCategory.php app/Models/ProductKitchenStationOverride.php app/Models/KitchenTicket.php app/Models/KitchenTicketItem.php app/Services/KitchenTicketService.php app/Http/Controllers/Apps/KitchenController.php app/Http/Controllers/Apps/KitchenStationController.php app/Http/Controllers/Auth/AuthenticatedSessionController.php database/seeders/PermissionSeeder.php database/seeders/RoleSeeder.php routes/web.php tests/Feature/Kitchen
```

Expected: `pint: ok`.

- [ ] **Step 8: Build the frontend**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds and emits the Kitchen pages and components.

- [ ] **Step 9: Commit**

```bash
git add docs/features/kitchen.md docs/feature-index.md docs/architecture-overview.md docs/testing-manual.md
git commit -m "docs(kitchen): document kitchen operations and QA"
```

---

## Self-Review Notes

**Spec coverage:**

| Spec area | Task |
|---|---|
| Data model, models, migrations | Task 1 |
| Routing rules, override/category/skip/audit | Task 2 |
| Ticket creation and snapshots | Task 3 |
| Status transitions, board access, cancellation | Task 4 |
| Dine-in accept, staff round, void | Task 5 |
| POS checkout integration and offline path | Task 6 |
| Permissions, kitchen role, login redirect | Task 7 |
| KDS controller, board JSON, routes | Task 8 |
| Station admin controller, mappings, routes | Task 9 |
| Sidebar and translations | Task 10 |
| KDS page, ticket card, station tabs | Task 11 |
| Station admin page | Task 12 |
| Docs, QA, full verification | Task 13 |

**Intentional boundaries:**

- No thermal kitchen printing, sound, websockets, customers, prices, refunds, or analytics.
- Existing dine-in and checkout behavior is unchanged except for the ticket calls inside their transactions.
- The KDS is polling-only; no new frontend dependency is added.

**Consistency checks:**

- `KitchenTicketService` method names and signatures are defined in Task 2 (routing), Task 3 (creation), and Task 4 (status/board/cancel), then consumed unchanged by Tasks 5–6 and 8.
- Routes named in Tasks 8–9 are exactly the routes used by Tasks 10–12.
- Station page props match `KitchenStationController@index` and the station payload keys match `openEdit()`.
- KDS page props match `KitchenController@index`; action routes match Task 8.
- `kitchen_enabled` is read with `Setting::getBool('kitchen_enabled', true)` everywhere.

## Verification Summary

Before declaring the phase complete, all of these must pass:

```bash
rtk php artisan test --filter=Kitchen
rtk php artisan test
rtk pint <kitchen PHP paths from Task 13 Step 7>
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

Manual QA is listed in `docs/testing-manual.md` under **Kitchen Display (KDS)**.


