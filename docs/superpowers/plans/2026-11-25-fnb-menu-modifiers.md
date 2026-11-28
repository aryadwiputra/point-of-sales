# F&B Menu Modifiers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a single-SKU F&B menu item carry modifier groups (size, sugar, toppings) with per-product price overrides, persist the selection from cart through checkout and dine-in, and let non-stocked menu items sell without touching inventory.

**Architecture:** Four new catalog tables (`modifier_groups`, `modifiers`, `product_modifier_groups`, `product_modifier_overrides`) plus snapshot child tables on cart, transaction detail, and dine order item. All prices are recomputed server-side; clients send only option IDs and a note. `ModifierService` owns attach/validation/effective-price logic; `CartLineSignature` keys cart merges on product + unit + sorted option IDs + normalized note.

**Tech Stack:** Laravel 13 / PHP 8.3, Eloquent, Inertia + React 19, Tailwind 3, PHPUnit 12 (SQLite `:memory:`), Sanctum, Spatie Permission.

**Spec:** `docs/superpowers/specs/2026-11-25-fnb-menu-modifiers-design.md`

## Global Constraints

- Every new migration is additive and timestamped `2026_11_25_0000NN`; no backfill, no data rewrite.
- `product_warehouse.stock` remains the operational stock; `products.stock` stays the aggregate. Any stock mutation still runs inside `DB::transaction` with `lockForUpdate()`.
- `track_stock=false` skips all stock gates, decrements, mutations, batch allocation, reorder suggestions, and low-stock notifications. HPP/profit is still recorded. Composites always track their components; `track_stock` is ignored for composites.
- Modifier price deltas are added to `base_unit_price`; percentage/qty-break discounts apply to the product price only, never to the delta. Bundle/buy-get stages include the delta because they use line totals.
- Server is the only price authority. Requests carry `modifier_ids` (array of ints) and `note`; responses carry snapshots (`group_name`, `name`, `price_delta`).
- Cart merge identity is `product_id + unit_id + line_signature`; `line_signature = sha1(sorted(unique(ids)) . '|' . normalized_note)`.
- `products.barcode` becomes nullable but keeps its unique index. Excel import still requires barcode.
- PHPUnit: `RefreshDatabase`, seed `PermissionSeeder → RoleSeeder → UserSeeder`, call `markEmailAsVerified()` before `actingAs()`, set `tax_rate=0` on test products.
- Do not add a frontend test runner. Frontend verification is `PUPPETEER_SKIP_DOWNLOAD=true npm run build` plus the manual checks in Task 14.
- Run `vendor/bin/pint` before each commit that touches PHP.

## File Map

**Create**
- `database/migrations/2026_11_25_000001_create_modifier_groups_table.php` … `000011_create_dine_order_item_modifiers_table.php`
- `app/Models/ModifierGroup.php`, `Modifier.php`, `ProductModifierOverride.php`, `CartModifier.php`, `TransactionDetailModifier.php`, `DineOrderItemModifier.php`
- `app/Services/ModifierService.php`
- `app/Support/CartLineSignature.php`
- `app/Http/Controllers/Apps/ModifierController.php`
- `resources/js/Components/POS/ModifierModal.jsx`
- `resources/js/Pages/Dashboard/Modifiers/Index.jsx`
- `docs/features/modifiers.md`
- Tests under `tests/Feature/Fnb/` and `tests/Feature/Api/PosModifierTest.php`

**Modify**
- `app/Models/Product.php`, `Cart.php`, `TransactionDetail.php`, `DineOrderItem.php`
- `app/Http/Controllers/Apps/TransactionController.php`, `ProductController.php`, `app/Http/Controllers/Api/PosApiController.php`
- `app/Http/Controllers/DineMenuController.php`, `DineOrderController.php`
- `app/Services/PricingService.php`, `CheckoutService.php`, `DineOrderService.php`, `ReorderService.php`, `ThermalPrintService.php`
- `app/Http/Middleware/HandleInertiaRequests.php`
- `app/Http/Resources/CartResource.php`, `ProductResource.php`
- `database/seeders/PermissionSeeder.php`
- `routes/web.php`
- `resources/js/Utils/offlineDb.js`, `resources/js/Components/POS/{ProductGrid,CartPanel}.jsx`
- `resources/js/Pages/Dashboard/Transactions/Index.jsx`, `resources/js/Pages/Dashboard/Products/{Create,Edit}.jsx`, `resources/js/Pages/Public/DineMenu.jsx`
- `resources/js/Pages/Dashboard/Transactions/Print.jsx`, `resources/views/pdf/{invoice,receipt_58,receipt_80}.blade.php`
- `docs/feature-index.md`, `docs/architecture-overview.md`, `docs/testing-manual.md`

---

### Task 1: Schema and Models

**Files:**
- Create: `database/migrations/2026_11_25_000001_create_modifier_groups_table.php`
- Create: `database/migrations/2026_11_25_000002_create_modifiers_table.php`
- Create: `database/migrations/2026_11_25_000003_create_product_modifier_groups_table.php`
- Create: `database/migrations/2026_11_25_000004_create_product_modifier_overrides_table.php`
- Create: `database/migrations/2026_11_25_000005_add_track_stock_to_products_table.php`
- Create: `database/migrations/2026_11_25_000006_make_product_barcode_nullable.php`
- Create: `database/migrations/2026_11_25_000007_add_note_and_line_signature_to_carts_table.php`
- Create: `database/migrations/2026_11_25_000008_add_note_to_transaction_details_table.php`
- Create: `database/migrations/2026_11_25_000009_create_cart_modifiers_table.php`
- Create: `database/migrations/2026_11_25_000010_create_transaction_detail_modifiers_table.php`
- Create: `database/migrations/2026_11_25_000011_create_dine_order_item_modifiers_table.php`
- Create: `app/Models/ModifierGroup.php`
- Create: `app/Models/Modifier.php`
- Create: `app/Models/ProductModifierOverride.php`
- Create: `app/Models/CartModifier.php`
- Create: `app/Models/TransactionDetailModifier.php`
- Create: `app/Models/DineOrderItemModifier.php`
- Modify: `app/Models/Product.php`
- Modify: `app/Models/Cart.php`
- Modify: `app/Models/TransactionDetail.php`
- Modify: `app/Models/DineOrderItem.php`
- Test: `tests/Feature/Fnb/ModifierSchemaTest.php`

**Interfaces:**
- Produces: tables/columns below; `Product::tracksStock(): bool`, `Product::modifierGroups()`, `Product::modifierOverrides()`, `Cart::modifiers()`, `TransactionDetail::modifiers()`, `DineOrderItem::modifiers()`.
- Produces: snapshots use `modifier_id`, `modifier_group_id`, `group_name`, `name`, `price_delta` column names everywhere.

- [ ] **Step 1: Write the migrations**

`2026_11_25_000001_create_modifier_groups_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('modifier_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('selection_type', 10)->default('single');
            $table->unsignedTinyInteger('min_select')->default(0);
            $table->unsignedTinyInteger('max_select')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modifier_groups');
    }
};
```

`2026_11_25_000002_create_modifiers_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('modifiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('modifier_group_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->integer('price_delta')->default(0);
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index(['modifier_group_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modifiers');
    }
};
```

`2026_11_25_000003_create_product_modifier_groups_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_modifier_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('modifier_group_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['product_id', 'modifier_group_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_modifier_groups');
    }
};
```

`2026_11_25_000004_create_product_modifier_overrides_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_modifier_overrides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('modifier_id')->constrained()->cascadeOnDelete();
            $table->integer('price_delta')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['product_id', 'modifier_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_modifier_overrides');
    }
};
```

`2026_11_25_000005_add_track_stock_to_products_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->boolean('track_stock')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('track_stock');
        });
    }
};
```

`2026_11_25_000006_make_product_barcode_nullable.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('barcode')->nullable()->change();
        });
    }

    public function down(): void
    {
        // Rollback fails if any product currently has a NULL barcode. Backfill those first.
        Schema::table('products', function (Blueprint $table) {
            $table->string('barcode')->nullable(false)->change();
        });
    }
};
```

`2026_11_25_000007_add_note_and_line_signature_to_carts_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->string('note', 255)->nullable()->after('price');
            $table->char('line_signature', 40)->nullable()->after('note')->index();
        });
    }

    public function down(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->dropIndex(['line_signature']);
            $table->dropColumn(['note', 'line_signature']);
        });
    }
};
```

`2026_11_25_000008_add_note_to_transaction_details_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transaction_details', function (Blueprint $table) {
            $table->string('note', 255)->nullable()->after('qty');
        });
    }

    public function down(): void
    {
        Schema::table('transaction_details', function (Blueprint $table) {
            $table->dropColumn('note');
        });
    }
};
```

`2026_11_25_000009_create_cart_modifiers_table.php` (repeat the same shape for `000010` → `transaction_detail_modifiers` with `transaction_detail_id`, and `000011` → `dine_order_item_modifiers` with `dine_order_item_id`):

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cart_modifiers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained()->cascadeOnDelete();
            $table->foreignId('modifier_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('modifier_group_id')->nullable()->constrained()->nullOnDelete();
            $table->string('group_name');
            $table->string('name');
            $table->integer('price_delta')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cart_modifiers');
    }
};
```

For `000010`, use table `transaction_detail_modifiers` and `$table->foreignId('transaction_detail_id')->constrained()->cascadeOnDelete();`. For `000011`, use `dine_order_item_modifiers` and `dine_order_item_id`.

- [ ] **Step 2: Write the failing schema test**

`tests/Feature/Fnb/ModifierSchemaTest.php`:

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ModifierSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_modifier_tables_exist(): void
    {
        foreach ([
            'modifier_groups',
            'modifiers',
            'product_modifier_groups',
            'product_modifier_overrides',
            'cart_modifiers',
            'transaction_detail_modifiers',
            'dine_order_item_modifiers',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table {$table}");
        }
    }

    public function test_products_support_track_stock_and_null_barcode(): void
    {
        $this->assertTrue(Schema::hasColumns('products', ['track_stock']));

        $product = Product::create([
            'title' => 'Es Teh',
            'sku' => 'TEST-ESTEH',
            'barcode' => null,
            'buy_price' => 2000,
            'sell_price' => 5000,
            'stock' => 0,
            'tax_rate' => 0,
        ]);

        $this->assertTrue($product->tracksStock());
        $this->assertNull($product->barcode);
    }

    public function test_cart_and_detail_columns_exist(): void
    {
        $this->assertTrue(Schema::hasColumns('carts', ['note', 'line_signature']));
        $this->assertTrue(Schema::hasColumns('transaction_details', ['note']));
    }
}
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `php artisan test --filter=ModifierSchemaTest`
Expected: FAIL — `Missing table modifier_groups` (or `no such column: track_stock`).

- [ ] **Step 4: Create the models**

`app/Models/ModifierGroup.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ModifierGroup extends Model
{
    use HasFactory;

    public const SELECTION_SINGLE = 'single';
    public const SELECTION_MULTIPLE = 'multiple';

    protected $fillable = [
        'name', 'selection_type', 'min_select', 'max_select', 'is_active', 'sort_order',
    ];

    protected $casts = [
        'min_select' => 'integer',
        'max_select' => 'integer',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function modifiers()
    {
        return $this->hasMany(Modifier::class)->orderBy('sort_order')->orderBy('id');
    }

    public function products()
    {
        return $this->belongsToMany(Product::class, 'product_modifier_groups')
            ->withPivot(['sort_order', 'is_active'])
            ->withTimestamps();
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function isSingle(): bool
    {
        return $this->selection_type === self::SELECTION_SINGLE;
    }
}
```

`app/Models/Modifier.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Modifier extends Model
{
    use HasFactory;

    protected $fillable = [
        'modifier_group_id', 'name', 'price_delta', 'is_default', 'is_active', 'sort_order',
    ];

    protected $casts = [
        'modifier_group_id' => 'integer',
        'price_delta' => 'integer',
        'is_default' => 'boolean',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function group()
    {
        return $this->belongsTo(ModifierGroup::class, 'modifier_group_id');
    }

    public function overrides()
    {
        return $this->hasMany(ProductModifierOverride::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
```

`app/Models/ProductModifierOverride.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductModifierOverride extends Model
{
    protected $fillable = ['product_id', 'modifier_id', 'price_delta', 'is_active'];

    protected $casts = [
        'product_id' => 'integer',
        'modifier_id' => 'integer',
        'price_delta' => 'integer',
        'is_active' => 'boolean',
    ];

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public function modifier()
    {
        return $this->belongsTo(Modifier::class);
    }
}
```

`app/Models/CartModifier.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CartModifier extends Model
{
    protected $fillable = [
        'cart_id', 'modifier_id', 'modifier_group_id', 'group_name', 'name', 'price_delta',
    ];

    protected $casts = [
        'cart_id' => 'integer',
        'modifier_id' => 'integer',
        'modifier_group_id' => 'integer',
        'price_delta' => 'integer',
    ];

    public function modifier()
    {
        return $this->belongsTo(Modifier::class);
    }
}
```

`app/Models/TransactionDetailModifier.php` and `app/Models/DineOrderItemModifier.php` are identical apart from the parent key (`transaction_detail_id` / `dine_order_item_id`) and the parent relation name:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TransactionDetailModifier extends Model
{
    protected $fillable = [
        'transaction_detail_id', 'modifier_id', 'modifier_group_id', 'group_name', 'name', 'price_delta',
    ];

    protected $casts = [
        'transaction_detail_id' => 'integer',
        'modifier_id' => 'integer',
        'modifier_group_id' => 'integer',
        'price_delta' => 'integer',
    ];

    public function modifier()
    {
        return $this->belongsTo(Modifier::class);
    }
}
```

- [ ] **Step 5: Wire the relations on existing models**

In `app/Models/Product.php`, add `'track_stock'` to `$fillable`, add `'track_stock' => 'boolean'` to `$casts`, then:

```php
    public function modifierGroups()
    {
        return $this->belongsToMany(ModifierGroup::class, 'product_modifier_groups')
            ->withPivot(['sort_order', 'is_active'])
            ->withTimestamps()
            ->orderBy('product_modifier_groups.sort_order');
    }

    public function modifierOverrides()
    {
        return $this->hasMany(ProductModifierOverride::class);
    }

    public function tracksStock(): bool
    {
        return (bool) ($this->track_stock ?? true);
    }
```

Also change the first line of `isLowStock()` to:

```php
        if (! $this->tracksStock() || $this->min_stock <= 0) {
            return false;
        }
```

In `app/Models/Cart.php`, add `'note', 'line_signature'` to `$fillable` and:

```php
    public function modifiers()
    {
        return $this->hasMany(CartModifier::class);
    }
```

In `app/Models/TransactionDetail.php`, add `'note'` to `$fillable` and:

```php
    public function modifiers()
    {
        return $this->hasMany(TransactionDetailModifier::class);
    }
```

In `app/Models/DineOrderItem.php`, add:

```php
    public function modifiers()
    {
        return $this->hasMany(DineOrderItemModifier::class);
    }
```

- [ ] **Step 6: Run the migration and the test**

Run: `php artisan migrate && php artisan test --filter=ModifierSchemaTest`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
vendor/bin/pint
git add database/migrations/2026_11_25_* app/Models tests/Feature/Fnb/ModifierSchemaTest.php
git commit -m "feat(fnb): add modifier and track_stock schema"
```

---

### Task 2: ModifierService and CartLineSignature

**Files:**
- Create: `app/Services/ModifierService.php`
- Create: `app/Support/CartLineSignature.php`
- Test: `tests/Feature/Fnb/ModifierServiceTest.php`

**Interfaces:**
- Produces: `ModifierService::attachableGroups(Product $product): Collection` (groups with `modifiers` relation filtered to active options; each option has a runtime `effective_price_delta` attribute).
- Produces: `ModifierService::selectionSnapshot(Product $product, array $modifierIds): array` → list of `['modifier_id'=>int,'modifier_group_id'=>int,'group_name'=>string,'name'=>string,'price_delta'=>int]`.
- Produces: `ModifierService::deltaFor(array $snapshot): int`.
- Produces: `ModifierService::syncProductGroups(Product $product, array $groupIds): void`, `syncOverrides(Product $product, array $modifierIdToDelta): void`.
- Produces: `CartLineSignature::make(array $modifierIds, ?string $note): string`.

- [ ] **Step 1: Write the failing test**

`tests/Feature/Fnb/ModifierServiceTest.php`:

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\ProductModifierOverride;
use App\Services\ModifierService;
use App\Support\CartLineSignature;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ModifierServiceTest extends TestCase
{
    use RefreshDatabase;

    private ModifierService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(ModifierService::class);
    }

    private function product(array $attributes = []): Product
    {
        static $seq = 0;
        $seq++;

        return Product::create(array_merge([
            'title' => 'Kopi Susu',
            'sku' => 'KOPI-'.$seq,
            'barcode' => null,
            'buy_price' => 5000,
            'sell_price' => 18000,
            'stock' => 0,
            'track_stock' => false,
            'tax_rate' => 0,
        ], $attributes));
    }

    public function test_effective_delta_prefers_product_override(): void
    {
        $product = $this->product();
        $group = ModifierGroup::create(['name' => 'Ukuran', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1]);
        $large = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Large', 'price_delta' => 5000]);
        $product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);
        ProductModifierOverride::create(['product_id' => $product->id, 'modifier_id' => $large->id, 'price_delta' => 7000, 'is_active' => true]);

        $snapshot = $this->service->selectionSnapshot($product->fresh(), [$large->id]);

        $this->assertSame(7000, $snapshot[0]['price_delta']);
        $this->assertSame(7000, $this->service->deltaFor($snapshot));
    }

    public function test_missing_required_group_is_rejected(): void
    {
        $product = $this->product();
        $group = ModifierGroup::create(['name' => 'Gula', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1]);
        Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Normal']);
        $product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        $this->expectException(ValidationException::class);
        $this->service->selectionSnapshot($product->fresh(), []);
    }

    public function test_option_from_another_product_is_rejected(): void
    {
        $product = $this->product();
        $group = ModifierGroup::create(['name' => 'Topping', 'selection_type' => 'multiple', 'min_select' => 0, 'max_select' => 3]);
        $boba = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Boba', 'price_delta' => 3000]);
        $other = $this->product(['title' => 'Teh']);
        $other->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        $this->expectException(ValidationException::class);
        $this->service->selectionSnapshot($product->fresh(), [$boba->id]);
    }

    public function test_single_group_rejects_two_options_and_max_select_is_enforced(): void
    {
        $product = $this->product();
        $group = ModifierGroup::create(['name' => 'Ukuran', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1]);
        $a = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Regular']);
        $b = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Large', 'price_delta' => 5000]);
        $product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        $this->expectException(ValidationException::class);
        $this->service->selectionSnapshot($product->fresh(), [$a->id, $b->id]);
    }

    public function test_inactive_override_disables_option_for_that_product(): void
    {
        $product = $this->product();
        $group = ModifierGroup::create(['name' => 'Susu', 'selection_type' => 'multiple', 'min_select' => 0, 'max_select' => 2]);
        $oat = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Oat']);
        $product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);
        ProductModifierOverride::create(['product_id' => $product->id, 'modifier_id' => $oat->id, 'price_delta' => 6000, 'is_active' => false]);

        $this->expectException(ValidationException::class);
        $this->service->selectionSnapshot($product->fresh(), [$oat->id]);
    }

    public function test_signature_is_order_independent_and_note_normalized(): void
    {
        $a = CartLineSignature::make([7, 3], '  Less   sugar ');
        $b = CartLineSignature::make([3, 7, 3], 'Less sugar');

        $this->assertSame($a, $b);
        $this->assertNotSame($a, CartLineSignature::make([7, 3], 'Less ice'));
        $this->assertSame(40, strlen($a));
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=ModifierServiceTest`
Expected: FAIL — class `App\Services\ModifierService` not found.

- [ ] **Step 3: Implement `CartLineSignature`**

```php
<?php

namespace App\Support;

class CartLineSignature
{
    public static function make(array $modifierIds, ?string $note): string
    {
        $ids = collect($modifierIds)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->sort()
            ->values()
            ->implode(',');

        $normalizedNote = trim(preg_replace('/\s+/', ' ', (string) $note) ?? '');

        return sha1($ids.'|'.$normalizedNote);
    }
}
```

- [ ] **Step 4: Implement `ModifierService`**

```php
<?php

namespace App\Services;

use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\ProductModifierOverride;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class ModifierService
{
    public function attachableGroups(Product $product): Collection
    {
        $product->loadMissing(['modifierGroups.modifiers', 'modifierOverrides']);

        $overrides = $product->modifierOverrides->keyBy('modifier_id');

        return $product->modifierGroups
            ->filter(fn (ModifierGroup $group) => $group->is_active && (bool) $group->pivot->is_active)
            ->map(function (ModifierGroup $group) use ($overrides) {
                $options = $group->modifiers
                    ->filter(function (Modifier $modifier) use ($overrides) {
                        if (! $modifier->is_active) {
                            return false;
                        }
                        $override = $overrides->get($modifier->id);

                        return ! $override || $override->is_active;
                    })
                    ->map(function (Modifier $modifier) use ($overrides) {
                        $modifier->effective_price_delta = $this->effectiveDelta($overrides->get($modifier->id), $modifier);

                        return $modifier;
                    })
                    ->values();

                $group->setRelation('modifiers', $options);

                return $group;
            })
            ->filter(fn (ModifierGroup $group) => $group->modifiers->isNotEmpty())
            ->values();
    }

    public function effectiveDelta(?ProductModifierOverride $override, Modifier $modifier): int
    {
        return (int) ($override?->price_delta ?? $modifier->price_delta);
    }

    public function selectionSnapshot(Product $product, array $modifierIds): array
    {
        $groups = $this->attachableGroups($product);
        $selectedIds = collect($modifierIds)->map(fn ($id) => (int) $id)->unique()->values();

        $allowed = $groups
            ->flatMap(fn (ModifierGroup $group) => $group->modifiers->map(fn (Modifier $modifier) => [
                'group' => $group,
                'modifier' => $modifier,
            ]))
            ->keyBy(fn (array $row) => $row['modifier']->id);

        foreach ($selectedIds as $id) {
            if (! $allowed->has($id)) {
                throw ValidationException::withMessages([
                    'modifier_ids' => "Modifier tidak valid untuk produk {$product->title}.",
                ]);
            }
        }

        foreach ($groups as $group) {
            $count = $group->modifiers->whereIn('id', $selectedIds->all())->count();
            $min = (int) $group->min_select;
            $max = $group->isSingle() ? 1 : $group->max_select;

            if ($count < $min) {
                throw ValidationException::withMessages([
                    'modifier_ids' => "Pilih minimal {$min} opsi untuk {$group->name}.",
                ]);
            }

            if ($max !== null && $count > $max) {
                throw ValidationException::withMessages([
                    'modifier_ids' => "Maksimal {$max} opsi untuk {$group->name}.",
                ]);
            }
        }

        return $selectedIds
            ->map(function (int $id) use ($allowed) {
                $row = $allowed->get($id);

                return [
                    'modifier_id' => $row['modifier']->id,
                    'modifier_group_id' => $row['group']->id,
                    'group_name' => $row['group']->name,
                    'name' => $row['modifier']->name,
                    'price_delta' => (int) $row['modifier']->effective_price_delta,
                ];
            })
            ->sortBy(fn (array $item) => $item['modifier_group_id'].'-'.$item['modifier_id'])
            ->values()
            ->all();
    }

    public function deltaFor(array $snapshot): int
    {
        return (int) array_sum(array_column($snapshot, 'price_delta'));
    }

    public function syncProductGroups(Product $product, array $groupIds): void
    {
        $sync = collect($groupIds)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->mapWithKeys(fn (int $id, int $index) => [$id => ['sort_order' => $index, 'is_active' => true]])
            ->all();

        $product->modifierGroups()->sync($sync);
    }

    public function syncOverrides(Product $product, array $modifierIdToDelta): void
    {
        $product->modifierOverrides()->delete();

        foreach ($modifierIdToDelta as $modifierId => $delta) {
            if ($delta === null || $delta === '') {
                continue;
            }

            ProductModifierOverride::create([
                'product_id' => $product->id,
                'modifier_id' => (int) $modifierId,
                'price_delta' => (int) $delta,
                'is_active' => true,
            ]);
        }
    }
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `php artisan test --filter=ModifierServiceTest`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
vendor/bin/pint
git add app/Services/ModifierService.php app/Support/CartLineSignature.php tests/Feature/Fnb/ModifierServiceTest.php
git commit -m "feat(fnb): add modifier resolution service and cart line signature"
```

### Task 3: Honour `track_stock` in Stock-Adjacent Features

**Files:**
- Modify: `app/Services/ReorderService.php:13`
- Modify: `app/Http/Middleware/HandleInertiaRequests.php:95`
- Test: `tests/Feature/Fnb/ProductTrackStockTest.php`

**Interfaces:**
- Consumes: `Product::tracksStock()` from Task 1.
- Produces: low-stock suggestions and notifications never include `track_stock=false` products.

- [ ] **Step 1: Write the failing test**

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Product;
use App\Services\ReorderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductTrackStockTest extends TestCase
{
    use RefreshDatabase;

    private function makeProduct(string $title, bool $trackStock, int $stock, int $minStock): Product
    {
        static $seq = 0;
        $seq++;

        return Product::create([
            'title' => $title,
            'sku' => 'TRACK-'.$seq,
            'barcode' => null,
            'buy_price' => 1000,
            'sell_price' => 5000,
            'stock' => $stock,
            'min_stock' => $minStock,
            'max_stock' => 50,
            'track_stock' => $trackStock,
            'tax_rate' => 0,
        ]);
    }

    public function test_non_stock_product_is_never_low_stock(): void
    {
        $product = $this->makeProduct('Es Kopi', false, 0, 10);

        $this->assertFalse($product->isLowStock());
        $this->assertFalse($product->tracksStock());
    }

    public function test_reorder_ignores_non_stock_products(): void
    {
        $tracked = $this->makeProduct('Biji Kopi', true, 2, 10);
        $this->makeProduct('Es Kopi', false, 0, 10);

        $ids = app(ReorderService::class)->getLowStockProducts()->pluck('id')->all();

        $this->assertContains($tracked->id, $ids);
        $this->assertCount(1, $ids);
    }
}
```

- [ ] **Step 2: Run it and verify failure**

Run: `php artisan test --filter=ProductTrackStockTest`
Expected: FAIL — reorder returns 2 products.

- [ ] **Step 3: Guard both queries**

`app/Services/ReorderService.php`, change the first query line to:

```php
        $query = Product::where('min_stock', '>', 0)->where('track_stock', true);
```

`app/Http/Middleware/HandleInertiaRequests.php`, in the low-stock query add a qualified condition after `->where('min_stock', '>', 0)`:

```php
                ->where('products.track_stock', true)
```

- [ ] **Step 4: Run the tests**

Run: `php artisan test --filter=ProductTrackStockTest`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
vendor/bin/pint
git add app/Services/ReorderService.php app/Http/Middleware/HandleInertiaRequests.php tests/Feature/Fnb/ProductTrackStockTest.php
git commit -m "feat(fnb): exclude non-stock products from restock and low-stock alerts"
```

---

### Task 4: Web Cart — Signature Merge, Note, Modifier Snapshot

**Files:**
- Modify: `app/Http/Controllers/Apps/TransactionController.php:32-52` (constructor + imports)
- Modify: `app/Http/Controllers/Apps/TransactionController.php:58-133` (index payload)
- Modify: `app/Http/Controllers/Apps/TransactionController.php:252-335` (`addToCart`)
- Modify: `app/Http/Controllers/Apps/TransactionController.php:369-427` (`updateCart`)
- Test: `tests/Feature/Fnb/CartModifierTest.php`

**Interfaces:**
- Consumes: `ModifierService::selectionSnapshot/deltaFor`, `CartLineSignature::make`.
- Produces: cart POST accepts `modifier_ids` (array<int>) and `note` (string ≤255).
- Produces: `Cart` rows always store `line_signature`; carts merge only on identical signature + unit.

- [ ] **Step 1: Write the failing test**

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Category;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartModifierTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;
    private Warehouse $warehouse;
    private Product $product;
    private Modifier $large;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();

        $category = Category::create(['name' => 'Minuman', 'image' => 'cat.png', 'description' => 'Minuman']);

        $this->product = Product::create([
            'title' => 'Kopi Susu',
            'sku' => 'KOPI-CART',
            'barcode' => null,
            'buy_price' => 5000,
            'sell_price' => 18000,
            'stock' => 0,
            'track_stock' => false,
            'category_id' => $category->id,
            'tax_rate' => 0,
        ]);

        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT', 'name' => 'Pusat', 'type' => 'main', 'is_active' => true, 'sort_order' => 0,
        ]);

        $group = ModifierGroup::create([
            'name' => 'Ukuran', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1,
        ]);
        $this->large = Modifier::create([
            'modifier_group_id' => $group->id, 'name' => 'Large', 'price_delta' => 3000,
        ]);
        $this->product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        app(CashierShiftService::class)->openShift($this->cashier, $this->cashier, 0, null, $this->warehouse->id);

        $this->actingAs($this->cashier);
    }

    public function test_required_group_blocks_add_without_selection(): void
    {
        $this->post(route('transactions.addToCart'), [
            'product_id' => $this->product->id,
            'qty' => 1,
        ])->assertSessionHasErrors('modifier_ids');

        $this->assertDatabaseCount('carts', 0);
    }

    public function test_add_stores_snapshot_and_modifier_price(): void
    {
        $this->post(route('transactions.addToCart'), [
            'product_id' => $this->product->id,
            'qty' => 2,
            'modifier_ids' => [$this->large->id],
            'note' => 'Less sugar',
        ])->assertRedirect();

        $cart = \App\Models\Cart::with('modifiers')->firstOrFail();

        $this->assertSame(42000, (int) $cart->price);
        $this->assertSame('Less sugar', $cart->note);
        $this->assertCount(1, $cart->modifiers);
        $this->assertSame(3000, (int) $cart->modifiers->first()->price_delta);
        $this->assertSame(40, strlen($cart->line_signature));
    }

    public function test_same_option_and_note_merges_but_different_note_does_not(): void
    {
        $base = ['product_id' => $this->product->id, 'qty' => 1, 'modifier_ids' => [$this->large->id], 'note' => 'Less sugar'];

        $this->post(route('transactions.addToCart'), $base);
        $this->post(route('transactions.addToCart'), $base);
        $this->post(route('transactions.addToCart'), [...$base, 'note' => 'No sugar']);

        $this->assertDatabaseCount('carts', 2);
        $this->assertSame(2, (int) \App\Models\Cart::where('note', 'Less sugar')->value('qty'));
    }

    public function test_update_quantity_preserves_modifier_delta(): void
    {
        $this->post(route('transactions.addToCart'), [
            'product_id' => $this->product->id,
            'qty' => 1,
            'modifier_ids' => [$this->large->id],
        ]);

        $cart = \App\Models\Cart::firstOrFail();

        $this->patch(route('transactions.updateCart', $cart->id), ['qty' => 3])->assertRedirect();

        $this->assertSame(63000, (int) $cart->fresh()->price);
    }
}
```

- [ ] **Step 2: Run it and verify failure**

Run: `php artisan test --filter=CartModifierTest`
Expected: FAIL — `modifier_ids` is not accepted, price stays 18000, no snapshot rows.

- [ ] **Step 3: Add the service to the controller and enrich the POS payload**

In `TransactionController.php` add imports:

```php
use App\Services\ModifierService;
use App\Support\CartLineSignature;
```

Add `protected readonly ModifierService $modifierService,` to the constructor parameter list.

Change the `index()` carts query:

```php
        $carts = Cart::with(['product', 'modifiers'])
            ->where('cashier_id', $userId)
            ->active()
            ->latest()
            ->get();
```

Change the product query to:

```php
        $products = Product::with(['category:id,name', 'units', 'modifierGroups.modifiers', 'modifierOverrides'])
            ->select('id', 'barcode', 'title', 'description', 'image', 'buy_price', 'sell_price', 'stock', 'category_id', 'is_composite', 'track_stock')
            ->when($warehouseId, function ($q) use ($warehouseId) {
                $q->where(function ($sub) use ($warehouseId) {
                    $sub->where('track_stock', false)
                        ->orWhereHas('warehouses', fn ($w) => $w->where('product_warehouse.warehouse_id', $warehouseId)
                            ->where('product_warehouse.stock', '>', 0));
                });
            }, function ($q) {
                $q->where(fn ($sub) => $sub->where('track_stock', false)->orWhere('stock', '>', 0));
            })
            ->orderBy('title')
            ->get();
```

Inside the `$products->map(...)` return array, after `'pricing_badge' => ...`, add:

```php
                'has_modifiers' => $this->modifierService->attachableGroups($product)->isNotEmpty(),
                'modifier_groups' => $this->modifierService->attachableGroups($product)->map(fn ($group) => [
                    'id' => $group->id,
                    'name' => $group->name,
                    'selection_type' => $group->selection_type,
                    'min_select' => (int) $group->min_select,
                    'max_select' => $group->max_select !== null ? (int) $group->max_select : null,
                    'options' => $group->modifiers->map(fn ($modifier) => [
                        'id' => $modifier->id,
                        'name' => $modifier->name,
                        'price_delta' => (int) $modifier->effective_price_delta,
                        'is_default' => (bool) $modifier->is_default,
                    ])->values(),
                ])->values(),
```

- [ ] **Step 4: Rewrite `addToCart`**

Replace validation with:

```php
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'unit_id' => ['nullable', 'integer'],
            'modifier_ids' => ['nullable', 'array'],
            'modifier_ids.*' => ['integer'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
```

After `$product` is found, insert:

```php
        $modifierIds = $validated['modifier_ids'] ?? [];
        $snapshot = $this->modifierService->selectionSnapshot($product, $modifierIds);
        $modifierDelta = $this->modifierService->deltaFor($snapshot);
        $note = $validated['note'] ?? null;
        $lineSignature = CartLineSignature::make(array_column($snapshot, 'modifier_id'), $note);
```

Change the non-composite stock gate to:

```php
            if ($product->tracksStock()) {
                $baseQty = $unitConversion->toBaseUnit($product, $unitId, $validated['qty']);

                $availableStock = $warehouseId
                    ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                    : (int) $product->stock;

                if ($availableStock < $baseQty) {
                    return redirect()->back()->with('error', 'Stok tidak mencukupi.');
                }
            }
```

Replace the merge/create block with:

```php
        $unitPrice = $sellPrice + $modifierDelta;

        $cart = Cart::with(['product', 'modifiers'])
            ->where('product_id', $validated['product_id'])
            ->where('cashier_id', auth()->user()->id)
            ->where('unit_id', $unitId)
            ->where('line_signature', $lineSignature)
            ->active()
            ->first();

        if ($cart) {
            $cart->increment('qty', $validated['qty']);
            $cart->price = $unitPrice * $cart->qty;
            $cart->save();
        } else {
            $cart = Cart::create([
                'cashier_id' => auth()->user()->id,
                'warehouse_id' => $warehouseId,
                'product_id' => $validated['product_id'],
                'unit_id' => $unitId,
                'conversion_factor' => $conversionFactor,
                'qty' => $validated['qty'],
                'price' => $unitPrice * $validated['qty'],
                'note' => $note,
                'line_signature' => $lineSignature,
            ]);

            $cart->modifiers()->createMany($snapshot);
        }
```

- [ ] **Step 5: Rewrite the price/stock section of `updateCart`**

Replace the validation with the same `qty` rule plus no extra fields (quantity-only). Then replace the composite load and stock block with:

```php
        $cart->loadMissing('modifiers');

        $modifierDelta = (int) $cart->modifiers->sum('price_delta');

        if ($product->is_composite) {
            $product->load('components');
        }

        if ($product->is_composite || $product->tracksStock()) {
            $unitConversion = app(UnitConversionService::class);
            $baseQty = $product->is_composite
                ? (int) $request->qty
                : $unitConversion->toBaseUnit($product, $cart->unit_id, $request->qty);

            $availableStock = $warehouseId
                ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                : (int) $product->stock;

            if ($availableStock < $baseQty) {
                return response()->json([
                    'success' => false,
                    'message' => 'Stok tidak mencukupi. Tersedia: '.$availableStock,
                ], 422);
            }
        }

        $baseUnitPrice = $product->is_composite
            ? (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty)
            : app(UnitConversionService::class)->getSellPrice($product, $cart->unit_id);

        $cart->qty = $request->qty;
        $cart->price = ($baseUnitPrice + $modifierDelta) * $request->qty;
        $cart->save();
```

- [ ] **Step 6: Run the tests**

Run: `php artisan test --filter=CartModifierTest`
Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
vendor/bin/pint
git add app/Http/Controllers/Apps/TransactionController.php tests/Feature/Fnb/CartModifierTest.php
git commit -m "feat(pos): accept modifiers and notes in web cart"
```

---

### Task 5: API Cart, Product Catalog, and Resources

**Files:**
- Modify: `app/Http/Controllers/Api/PosApiController.php:147-182, 269-395`
- Modify: `app/Http/Resources/CartResource.php`
- Modify: `app/Http/Resources/ProductResource.php`
- Test: `tests/Feature/Api/PosModifierTest.php`

**Interfaces:**
- Consumes: everything Task 4 produces, plus `ModifierService`.
- Produces: `POST /api/v1/pos/cart` and `PUT /api/v1/pos/cart/{cart}` accept the same payload.
- Produces: `CartResource` includes `note`, `modifiers[]`; `ProductResource` includes `track_stock`, `modifier_groups[]`.

- [ ] **Step 1: Write the failing test**

```php
<?php

namespace Tests\Feature\Api;

use App\Models\Category;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PosModifierTest extends TestCase
{
    use RefreshDatabase;

    private User $cashier;
    private Product $product;
    private Modifier $large;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $category = Category::create(['name' => 'Minuman', 'image' => 'cat.png', 'description' => 'Minuman']);

        $this->product = Product::create([
            'title' => 'Kopi Susu',
            'sku' => 'KOPI-API',
            'barcode' => null,
            'buy_price' => 5000,
            'sell_price' => 18000,
            'stock' => 0,
            'track_stock' => false,
            'category_id' => $category->id,
            'tax_rate' => 0,
        ]);

        $warehouse = Warehouse::create([
            'code' => 'PUSAT', 'name' => 'Pusat', 'type' => 'main', 'is_active' => true, 'sort_order' => 0,
        ]);

        $group = ModifierGroup::create([
            'name' => 'Ukuran', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1,
        ]);
        $this->large = Modifier::create([
            'modifier_group_id' => $group->id, 'name' => 'Large', 'price_delta' => 3000,
        ]);
        $this->product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        app(CashierShiftService::class)->openShift($this->cashier, $this->cashier, 0, null, $warehouse->id);

        Sanctum::actingAs($this->cashier, ['pos-access']);
    }

    public function test_product_list_exposes_modifier_groups_and_non_stock_items(): void
    {
        $response = $this->getJson('/api/v1/pos/products')->assertOk();

        $row = collect($response->json('data'))->firstWhere('id', $this->product->id);

        $this->assertNotNull($row);
        $this->assertFalse($row['track_stock']);
        $this->assertSame(1, count($row['modifier_groups']));
        $this->assertSame(3000, $row['modifier_groups'][0]['options'][0]['price_delta']);
    }

    public function test_add_and_update_cart_preserve_modifiers(): void
    {
        $response = $this->postJson('/api/v1/pos/cart', [
            'product_id' => $this->product->id,
            'qty' => 1,
            'modifier_ids' => [$this->large->id],
            'note' => 'Less sugar',
        ])->assertOk();

        $cartId = $response->json('data.id');
        $this->assertSame(21000, (int) $response->json('data.price'));
        $this->assertSame('Less sugar', $response->json('data.note'));
        $this->assertSame(3000, (int) $response->json('data.modifiers.0.price_delta'));

        $this->putJson('/api/v1/pos/cart/'.$cartId, ['qty' => 2])
            ->assertOk()
            ->assertJsonPath('data.price', 42000);
    }

    public function test_missing_required_modifier_returns_422(): void
    {
        $this->postJson('/api/v1/pos/cart', [
            'product_id' => $this->product->id,
            'qty' => 1,
        ])->assertStatus(422)->assertJsonValidationErrors('modifier_ids');
    }
}
```

- [ ] **Step 2: Run it and verify failure**

Run: `php artisan test --filter=PosModifierTest`
Expected: FAIL — product list omits `track_stock`/`modifier_groups`; cart rejects `modifier_ids`.

- [ ] **Step 3: Update `ProductResource`**

Add to the returned array:

```php
            'track_stock' => (bool) $this->tracksStock(),
            'modifier_groups' => $this->whenLoaded('modifierGroups', fn () => app(\App\Services\ModifierService::class)
                ->attachableGroups($this->resource)
                ->map(fn ($group) => [
                    'id' => $group->id,
                    'name' => $group->name,
                    'selection_type' => $group->selection_type,
                    'min_select' => (int) $group->min_select,
                    'max_select' => $group->max_select !== null ? (int) $group->max_select : null,
                    'options' => $group->modifiers->map(fn ($modifier) => [
                        'id' => $modifier->id,
                        'name' => $modifier->name,
                        'price_delta' => (int) $modifier->effective_price_delta,
                        'is_default' => (bool) $modifier->is_default,
                    ])->values(),
                ])->values()),
```

- [ ] **Step 4: Update `CartResource`**

Add to the array:

```php
            'note' => $this->note,
            'modifiers' => $this->whenLoaded('modifiers', fn () => $this->modifiers->map(fn ($modifier) => [
                'id' => $modifier->id,
                'modifier_id' => $modifier->modifier_id,
                'modifier_group_id' => $modifier->modifier_group_id,
                'group_name' => $modifier->group_name,
                'name' => $modifier->name,
                'price_delta' => (int) $modifier->price_delta,
            ])->values()),
```

- [ ] **Step 5: Update `PosApiController`**

Add imports:

```php
use App\Services\ModifierService;
use App\Support\CartLineSignature;
```

Add `protected readonly ModifierService $modifierService,` to the constructor.

In `products()`, load modifiers and relax the stock filter:

```php
        $products = Product::query()
            ->with(['category', 'modifierGroups.modifiers', 'modifierOverrides'])
            ->when($warehouseId, function ($q) use ($warehouseId) {
                $q->where(function ($sub) use ($warehouseId) {
                    $sub->where('track_stock', false)
                        ->orWhereHas('warehouses', fn ($w) => $w->where('product_warehouse.warehouse_id', $warehouseId)
                            ->where('product_warehouse.stock', '>', 0));
                });
            }, function ($q) {
                $q->where(fn ($sub) => $sub->where('track_stock', false)->orWhere('stock', '>', 0));
            })
```

In `cart()`, change the eager load to `Cart::with(['product', 'unit', 'modifiers'])`.

In `scan()`, load `['category', 'modifierGroups.modifiers', 'modifierOverrides']` and include `modifier_groups` through `ProductResource` (no extra code needed once the resource changes).

In `addToCart()` add the validation rules:

```php
            'modifier_ids' => ['nullable', 'array'],
            'modifier_ids.*' => ['integer'],
            'note' => ['nullable', 'string', 'max:255'],
```

After the product existence check:

```php
        $snapshot = $this->modifierService->selectionSnapshot($product, $validated['modifier_ids'] ?? []);
        $modifierDelta = $this->modifierService->deltaFor($snapshot);
        $note = $validated['note'] ?? null;
        $lineSignature = CartLineSignature::make(array_column($snapshot, 'modifier_id'), $note);
```

Wrap the non-composite stock check in `if ($product->tracksStock()) { ... }`.

Replace the merge block with:

```php
        $unitPrice = $sellPrice + $modifierDelta;

        $cart = Cart::with(['product', 'modifiers'])
            ->where('product_id', $validated['product_id'])
            ->where('cashier_id', $request->user()->id)
            ->where('unit_id', $unitId)
            ->where('line_signature', $lineSignature)
            ->active()
            ->first();

        if ($cart) {
            $cart->increment('qty', $validated['qty']);
            $cart->price = $unitPrice * $cart->qty;
            $cart->save();
        } else {
            $cart = Cart::create([
                'cashier_id' => $request->user()->id,
                'warehouse_id' => $warehouseId,
                'product_id' => $validated['product_id'],
                'unit_id' => $unitId,
                'conversion_factor' => $conversionFactor,
                'qty' => $validated['qty'],
                'price' => $unitPrice * $validated['qty'],
                'note' => $note,
                'line_signature' => $lineSignature,
            ]);
            $cart->modifiers()->createMany($snapshot);
        }

        return $this->ok(
            new CartResource($cart->load('product', 'unit', 'modifiers')),
            'Produk ditambahkan ke keranjang'
        );
```

In `updateCart()`, add `$cart->loadMissing('modifiers');`, compute `$modifierDelta = (int) $cart->modifiers->sum('price_delta');`, wrap the non-composite stock check in `if ($product->is_composite || $product->tracksStock())`, and set:

```php
        $baseUnitPrice = $product->is_composite
            ? (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty)
            : $this->unitConversionService->getSellPrice($product, $cart->unit_id);

        $cart->qty = $validated['qty'];
        $cart->price = ($baseUnitPrice + $modifierDelta) * $validated['qty'];
        $cart->save();

        return $this->ok(new CartResource($cart->load('product', 'unit', 'modifiers')), 'Keranjang diperbarui');
```

- [ ] **Step 6: Run the tests**

Run: `php artisan test --filter=PosModifierTest`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
vendor/bin/pint
git add app/Http/Controllers/Api/PosApiController.php app/Http/Resources tests/Feature/Api/PosModifierTest.php
git commit -m "feat(api): expose modifiers and note on POS cart endpoints"
```

---

### Task 6: Pricing Includes Modifier Deltas

**Files:**
- Modify: `app/Services/PricingService.php:172-195`
- Test: `tests/Feature/Fnb/PricingModifierTest.php`

**Interfaces:**
- Consumes: `Cart::modifiers()`.
- Produces: `buildPreview()` `base_unit_price` = product base + summed deltas; `line_base_total` includes delta.

- [ ] **Step 1: Write the failing test**

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Cart;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\Warehouse;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingModifierTest extends TestCase
{
    use RefreshDatabase;

    public function test_preview_includes_modifier_delta_in_base_price(): void
    {
        $product = Product::create([
            'title' => 'Kopi', 'sku' => 'PRICING-KOPI', 'barcode' => null,
            'buy_price' => 5000, 'sell_price' => 18000, 'stock' => 0,
            'track_stock' => false, 'tax_rate' => 0,
        ]);
        $warehouse = Warehouse::create([
            'code' => 'PUSAT', 'name' => 'Pusat', 'type' => 'main', 'is_active' => true, 'sort_order' => 0,
        ]);
        $group = ModifierGroup::create([
            'name' => 'Extra', 'selection_type' => 'multiple', 'min_select' => 0, 'max_select' => 5,
        ]);
        $shot = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Extra Shot', 'price_delta' => 5000]);

        $cart = Cart::create([
            'cashier_id' => 1, 'warehouse_id' => $warehouse->id, 'product_id' => $product->id,
            'unit_id' => null, 'conversion_factor' => 1, 'qty' => 2, 'price' => 46000,
            'line_signature' => str_repeat('a', 40),
        ]);
        $cart->modifiers()->create([
            'modifier_id' => $shot->id, 'modifier_group_id' => $group->id,
            'group_name' => 'Extra', 'name' => 'Extra Shot', 'price_delta' => 5000,
        ]);

        $preview = app(PricingService::class)->previewCart(collect([$cart->fresh('product', 'modifiers')]));
        $item = $preview['items'][0];

        $this->assertSame(23000, $item['base_unit_price']);
        $this->assertSame(46000, $item['line_base_total']);
        $this->assertSame(46000, $item['line_total']);
    }
}
```

- [ ] **Step 2: Run it and verify failure**

Run: `php artisan test --filter=PricingModifierTest`
Expected: FAIL — `base_unit_price` is 18000.

- [ ] **Step 3: Inject the delta**

At the start of `buildPreview()` add:

```php
        $carts->loadMissing('modifiers');
```

Change the `$baseUnitPrice` assignment to:

```php
            $modifierDelta = (int) $cart->modifiers->sum('price_delta');

            $baseUnitPrice = $cart->product->is_composite
                ? (int) round($cart->price / max(1, (int) $cart->qty))
                : $this->basePriceFor($cart->product, $customer, $outlet) + $modifierDelta;
```

- [ ] **Step 4: Run the tests**

Run: `php artisan test --filter=PricingModifierTest`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
vendor/bin/pint
git add app/Services/PricingService.php tests/Feature/Fnb/PricingModifierTest.php
git commit -m "feat(fnb): include modifier deltas in pricing preview"
```

---

### Task 7: Checkout Snapshot and Non-Stock Bypass

**Files:**
- Modify: `app/Services/CheckoutService.php:31-159, 161-325`
- Test: `tests/Feature/Fnb/CheckoutModifierTest.php`

**Interfaces:**
- Consumes: `cart.modifiers`, `cart.note`, `Product::tracksStock()`.
- Produces: `transaction_details.note` and `transaction_detail_modifiers` rows for every checked-out line.

- [ ] **Step 1: Write the failing test**

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Support\Checkout\CheckoutContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutModifierTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_copies_snapshot_note_and_skips_stock_for_non_stock_item(): void
    {
        $this->seed([\Database\Seeders\PermissionSeeder::class, \Database\Seeders\RoleSeeder::class, \Database\Seeders\UserSeeder::class]);
        $cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $cashier->markEmailAsVerified();
        $this->actingAs($cashier);

        $category = Category::create(['name' => 'Minuman', 'image' => 'cat.png', 'description' => 'Minuman']);
        $warehouse = Warehouse::create(['code' => 'PUSAT', 'name' => 'Pusat', 'type' => 'main', 'is_active' => true, 'sort_order' => 0]);

        $product = Product::create([
            'title' => 'Kopi Susu', 'sku' => 'CHK-KOPI', 'barcode' => null,
            'buy_price' => 5000, 'sell_price' => 18000, 'stock' => 0,
            'track_stock' => false, 'category_id' => $category->id, 'tax_rate' => 0,
        ]);
        $warehouse->products()->attach($product->id, ['stock' => 0]);

        $group = ModifierGroup::create(['name' => 'Ukuran', 'selection_type' => 'single', 'min_select' => 1, 'max_select' => 1]);
        $large = Modifier::create(['modifier_group_id' => $group->id, 'name' => 'Large', 'price_delta' => 3000]);
        $product->modifierGroups()->attach($group->id, ['sort_order' => 0, 'is_active' => true]);

        app(CashierShiftService::class)->openShift($cashier, $cashier, 0, null, $warehouse->id);

        $this->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'qty' => 1,
            'modifier_ids' => [$large->id],
            'note' => 'Less sugar',
        ]);

        $this->assertSame(21000, (int) Cart::firstOrFail()->price);

        $transaction = app(CheckoutService::class)->execute(new CheckoutContext(
            userId: $cashier->id,
            customer: null,
            voucher: null,
            manualDiscount: 0,
            shippingCost: 0,
            requestedRedeemPoints: 0,
            isPayLater: false,
            dueDate: null,
            orderType: null,
            note: null,
            customerNpwp: null,
            isCashPayment: true,
            cashAmount: 21000,
            paymentGateway: null,
            useTenders: false,
            tenderInput: [],
            outlet: null,
            bankAccountId: null,
        ));

        $detail = $transaction->details()->with('modifiers')->firstOrFail();

        $this->assertSame(21000, (int) $detail->price);
        $this->assertSame('Less sugar', $detail->note);
        $this->assertSame(1, $detail->modifiers->count());
        $this->assertSame(3000, (int) $detail->modifiers->first()->price_delta);
        $this->assertDatabaseCount('stock_mutations', 0);
        $this->assertSame(0, (int) $warehouse->products()->where('product_id', $product->id)->first()->pivot->stock);
    }
}
```

- [ ] **Step 2: Run it and verify failure**

Run: `php artisan test --filter=CheckoutModifierTest`
Expected: FAIL — no note/modifier rows; stock mutation may also throw.

- [ ] **Step 3: Load modifiers and copy the snapshot**

In `execute()` change the cart load to:

```php
        $carts = Cart::with(['product', 'modifiers'])
```

In `processCartItems()` add `'note' => $cart->note,` to the detail `create([...])` array, and immediately after `$detail = ...` insert:

```php
            $detail->modifiers()->createMany(
                $cart->modifiers->map(fn ($modifier) => [
                    'modifier_id' => $modifier->modifier_id,
                    'modifier_group_id' => $modifier->modifier_group_id,
                    'group_name' => $modifier->group_name,
                    'name' => $modifier->name,
                    'price_delta' => $modifier->price_delta,
                ])->all()
            );
```

Change the branch that starts the stock block from:

```php
            } else {
                $baseQty = (int) round($cart->qty * (float) ($cart->conversion_factor ?? 1));
```

to:

```php
            } elseif ($product->tracksStock()) {
                $baseQty = (int) round($cart->qty * (float) ($cart->conversion_factor ?? 1));
```

- [ ] **Step 4: Run the tests**

Run: `php artisan test --filter=CheckoutModifierTest`
Expected: PASS.

- [ ] **Step 5: Run the existing checkout suite for regressions**

Run: `php artisan test --filter=CheckoutServiceTest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
vendor/bin/pint
git add app/Services/CheckoutService.php tests/Feature/Fnb/CheckoutModifierTest.php
git commit -m "feat(fnb): snapshot modifiers at checkout and bypass stock for menu items"
```

### Task 8: Dine-In Menu Payload, Order Snapshot, and Accept

**Files:**
- Modify: `app/Http/Controllers/DineMenuController.php`
- Modify: `app/Http/Controllers/DineOrderController.php`
- Modify: `app/Services/DineOrderService.php`
- Test: `tests/Feature/Fnb/DineInModifierTest.php`

**Interfaces:**
- Consumes: `ModifierService::attachableGroups()`, `selectionSnapshot()`, `deltaFor()` from Task 2; `Product::tracksStock()` from Task 1; `DineOrderItem::modifiers()` from Task 1.
- Produces: `GET /dine/{token}` product payload gains `track_stock`, `has_modifiers`, `modifier_groups[]` (each group has `id`, `name`, `selection_type`, `min_select`, `max_select`, `modifiers[]` with `id`, `name`, `price_delta`, `is_default`).
- Produces: `POST /dine/{token}/order` accepts `items.*.modifier_ids[]`; item `price` includes deltas; order item modifiers are persisted as snapshots.

- [ ] **Step 1: Write the failing test**

`tests/Feature/Fnb/DineInModifierTest.php`:

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Category;
use App\Models\DineOrder;
use App\Models\DiningTable;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\DineOrderService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class DineInModifierTest extends TestCase
{
    use RefreshDatabase;

    protected User $cashier;

    protected Warehouse $warehouse;

    protected Product $product;

    protected Modifier $large;

    protected DiningTable $table;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();

        $this->warehouse = Warehouse::create([
            'code' => 'PUSAT',
            'name' => 'Gudang Pusat',
            'type' => 'main',
            'is_active' => true,
            'sort_order' => 0,
        ]);

        app(CashierShiftService::class)->openShift(
            $this->cashier,
            $this->cashier,
            0,
            null,
            $this->warehouse->id,
        );

        $category = Category::create([
            'name' => 'Minuman',
            'image' => 'categories/drink.jpg',
            'description' => null,
        ]);

        $this->product = Product::create([
            'title' => 'Kopi Susu',
            'sku' => 'KOPI-DINE-'.uniqid(),
            'barcode' => null,
            'buy_price' => 5000,
            'sell_price' => 18000,
            'stock' => 100,
            'track_stock' => false,
            'tax_rate' => 0,
            'category_id' => $category->id,
        ]);
        $this->warehouse->products()->attach($this->product->id, ['stock' => 100]);

        $group = ModifierGroup::create([
            'name' => 'Ukuran',
            'selection_type' => 'single',
            'min_select' => 1,
            'max_select' => 1,
        ]);

        $this->large = Modifier::create([
            'modifier_group_id' => $group->id,
            'name' => 'Large',
            'price_delta' => 5000,
        ]);

        $this->product->modifierGroups()->attach($group->id, [
            'sort_order' => 0,
            'is_active' => true,
        ]);

        $this->table = DiningTable::create([
            'name' => 'Meja 1',
            'token' => (string) Str::uuid(),
            'capacity' => 2,
            'pos_x' => 1,
            'pos_y' => 1,
            'shape' => 'square',
            'sort_order' => 0,
            'is_active' => true,
        ]);

        $this->actingAs($this->cashier);
    }

    public function test_dine_order_prices_and_snapshots_modifiers_then_accepts_them(): void
    {
        $this->post(route('dine-order.store', $this->table->token), [
            'items' => [[
                'product_id' => $this->product->id,
                'qty' => 1,
                'note' => 'Less ice',
                'modifier_ids' => [$this->large->id],
            ]],
            'payment_option' => 'pay_at_counter',
        ])->assertRedirect();

        $order = DineOrder::with('items.modifiers')->firstOrFail();
        $item = $order->items->first();

        $this->assertSame(23000, (int) $item->price);
        $this->assertSame('Less ice', $item->note);
        $this->assertCount(1, $item->modifiers);
        $this->assertSame(5000, (int) $item->modifiers->first()->price_delta);

        app(DineOrderService::class)->accept($order);

        $this->assertDatabaseHas('transaction_details', [
            'product_id' => $this->product->id,
            'note' => 'Less ice',
            'unit_price' => 23000,
        ]);
        $this->assertDatabaseHas('transaction_detail_modifiers', [
            'group_name' => 'Ukuran',
            'name' => 'Large',
            'price_delta' => 5000,
        ]);

        $this->assertSame(100, (int) $this->product->fresh()->stock);
        $this->assertSame(100, (int) $this->product->fresh()->warehouses()->first()->pivot->stock);
    }

    public function test_missing_required_modifier_group_is_rejected(): void
    {
        $this->post(route('dine-order.store', $this->table->token), [
            'items' => [[
                'product_id' => $this->product->id,
                'qty' => 1,
                'modifier_ids' => [],
            ]],
            'payment_option' => 'pay_at_counter',
        ])->assertSessionHasErrors('modifier_ids');

        $this->assertDatabaseCount('dine_orders', 0);
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=DineInModifierTest`
Expected: FAIL — `modifier_ids` is not validated and the item price is `18000`.

- [ ] **Step 3: Add modifier data to the public menu payload**

In `app/Http/Controllers/DineMenuController.php`, add imports:

```php
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Services\ModifierService;
```

Inject the service:

```php
    public function __construct(
        private PricingService $pricingService,
        private ModifierService $modifierService,
    ) {}
```

Replace the product query and mapping with:

```php
        $products = Product::where('is_active', true)
            ->where(function ($query) use ($outlet) {
                $query->where('track_stock', false)
                    ->orWhere(function ($inStock) use ($outlet) {
                        $inStock->where('stock', '>', 0);
                        if ($outlet) {
                            $inStock->orWhereHas('warehouses', fn ($warehouse) => $warehouse
                                ->where('outlet_id', $outlet->id)
                                ->where('stock', '>', 0));
                        }
                    });
            })
            ->with(['category', 'units.unit'])
            ->get();

        // ponytail: previewProducts() returns arrays keyed by product id (pricing fields only) — merge the effective price back onto model-shaped payloads the menu page expects
        $previews = $this->pricingService->previewProducts($products, null, null, $outlet);

        $products = $products->map(function (Product $product) use ($previews) {
            $preview = $previews->get($product->id);
            $groups = $this->modifierService->attachableGroups($product);

            return [
                'id' => $product->id,
                'title' => $product->title,
                'image' => $product->image,
                'category_id' => $product->category_id,
                'sell_price' => (int) ($preview['effective_unit_price'] ?? $product->sell_price),
                'track_stock' => $product->tracksStock(),
                'has_modifiers' => $groups->isNotEmpty(),
                'modifier_groups' => $groups->map(fn (ModifierGroup $group) => [
                    'id' => $group->id,
                    'name' => $group->name,
                    'selection_type' => $group->selection_type,
                    'min_select' => (int) $group->min_select,
                    'max_select' => $group->max_select === null ? null : (int) $group->max_select,
                    'modifiers' => $group->modifiers->map(fn (Modifier $modifier) => [
                        'id' => $modifier->id,
                        'name' => $modifier->name,
                        'price_delta' => (int) $modifier->effective_price_delta,
                        'is_default' => (bool) $modifier->is_default,
                    ])->values(),
                ])->values(),
            ];
        })->values();
```

- [ ] **Step 4: Validate, price, and persist modifier snapshots on submit**

In `app/Http/Controllers/DineOrderController.php`, add the import and constructor dependency:

```php
use App\Services\ModifierService;
```

```php
    public function __construct(
        private PricingService $pricingService,
        private ModifierService $modifierService,
    ) {}
```

Add validation rules after `items.*.note`:

```php
            'items.*.modifier_ids' => ['nullable', 'array'],
            'items.*.modifier_ids.*' => ['integer'],
```

Inside the item loop, replace the stock check and price computation with:

```php
            $snapshot = $this->modifierService->selectionSnapshot($product, $item['modifier_ids'] ?? []);
            $modifierDelta = $this->modifierService->deltaFor($snapshot);

            // Public orders are routed to the outlet's warehouse when accepted.
            $available = $this->availableStock($product, $outlet);

            // ponytail: a non-stocked menu item has no inventory gate; composites always consume their components
            if (($product->is_composite || $product->tracksStock()) && $available < $baseQty) {
                return back()->with('error', "Stok {$product->title} tidak mencukupi (tersedia: {$available}).");
            }

            $preview = $previews->get($product->id);
            $price = (int) ($preview['effective_unit_price'] ?? $product->sell_price) + $modifierDelta;
            $subtotal += $price * $item['qty'];
            $orderItems[] = [
                'product_id' => $item['product_id'],
                'unit_id' => $unitId,
                'conversion_factor' => $conversionFactor,
                'qty' => $item['qty'],
                'price' => $price,
                'note' => $item['note'] ?? null,
                'modifiers' => $snapshot,
            ];
```

Replace the order-item creation loop with:

```php
        foreach ($orderItems as $item) {
            $modifiers = $item['modifiers'];
            unset($item['modifiers']);

            $orderItem = $order->items()->create($item);

            if ($modifiers !== []) {
                $orderItem->modifiers()->createMany($modifiers);
            }
        }
```

- [ ] **Step 5: Copy the snapshot on accept and skip stock for non-stocked items**

In `app/Services/DineOrderService.php`, change the eager load inside `accept()`:

```php
            $order = DineOrder::with(['items.product.components', 'items.modifiers', 'table.area.outlet'])
```

Add `note` to the detail creation array:

```php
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
```

Change the non-composite stock branch from:

```php
                } else {
                    $baseQty = $item->baseQuantity();
```

to:

```php
                } elseif ($product->tracksStock()) {
                    $baseQty = $item->baseQuantity();
```

- [ ] **Step 6: Run the tests**

Run: `php artisan test --filter=DineInModifierTest`
Expected: PASS (2 tests).

Then run the existing dine-in coverage:

Run: `php artisan test --filter=Dine`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
vendor/bin/pint
git add app/Http/Controllers/DineMenuController.php app/Http/Controllers/DineOrderController.php app/Services/DineOrderService.php tests/Feature/Fnb/DineInModifierTest.php
git commit -m "feat(fnb): carry modifiers and notes through dine-in orders"
```

### Task 9: Admin Product Backend — Optional Barcode, track_stock, Modifier Attach

**Files:**
- Modify: `app/Http/Controllers/Apps/ProductController.php`
- Test: `tests/Feature/Fnb/ProductModifierAdminTest.php`

**Interfaces:**
- Consumes: `ModifierService::syncProductGroups()`, `syncOverrides()` from Task 2; `modifier_groups` and `modifier_overrides` tables from Task 1.
- Produces: `POST /dashboard/products` and `PATCH /dashboard/products/{product}` accept `barcode` (nullable), `track_stock` (boolean, default true), `modifier_groups[]`, `modifier_overrides{modifierId: delta}`.
- Produces: `GET /dashboard/products/create` and `/edit` props `modifierGroups`; edit also gets `productModifierGroups` and `productModifierOverrides`.

- [ ] **Step 1: Write the failing test**

`tests/Feature/Fnb/ProductModifierAdminTest.php`:

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Category;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductModifierAdminTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected Category $category;

    protected ModifierGroup $group;

    protected Modifier $large;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->category = Category::create([
            'name' => 'Minuman',
            'image' => 'categories/drink.jpg',
            'description' => null,
        ]);

        $this->group = ModifierGroup::create([
            'name' => 'Ukuran',
            'selection_type' => 'single',
            'min_select' => 1,
            'max_select' => 1,
        ]);

        $this->large = Modifier::create([
            'modifier_group_id' => $this->group->id,
            'name' => 'Large',
            'price_delta' => 5000,
        ]);

        $this->actingAs($this->admin);
    }

    public function test_product_can_be_created_without_barcode_with_modifiers(): void
    {
        $this->post(route('products.store'), [
            'barcode' => '',
            'sku' => 'KOPI-ADM-'.uniqid(),
            'title' => 'Kopi Susu',
            'category_id' => $this->category->id,
            'buy_price' => 5000,
            'sell_price' => 18000,
            'stock' => 0,
            'track_stock' => false,
            'tax_rate' => 0,
            'modifier_groups' => [$this->group->id],
            'modifier_overrides' => [$this->large->id => 9000],
            'units' => [],
        ])->assertRedirect(route('products.index'));

        $product = Product::where('title', 'Kopi Susu')->firstOrFail();

        $this->assertNull($product->barcode);
        $this->assertFalse($product->tracksStock());
        $this->assertDatabaseHas('product_modifier_groups', [
            'product_id' => $product->id,
            'modifier_group_id' => $this->group->id,
        ]);
        $this->assertDatabaseHas('product_modifier_overrides', [
            'product_id' => $product->id,
            'modifier_id' => $this->large->id,
            'price_delta' => 9000,
        ]);
    }

    public function test_product_update_keeps_null_barcode_and_syncs_modifiers(): void
    {
        $product = Product::create([
            'title' => 'Teh',
            'sku' => 'TEH-ADM-'.uniqid(),
            'barcode' => null,
            'buy_price' => 3000,
            'sell_price' => 10000,
            'stock' => 0,
            'track_stock' => false,
            'tax_rate' => 0,
            'category_id' => $this->category->id,
        ]);

        $this->patch(route('products.update', $product->id), [
            'barcode' => '',
            'sku' => $product->sku,
            'title' => 'Teh Manis',
            'category_id' => $this->category->id,
            'buy_price' => 3000,
            'sell_price' => 12000,
            'min_stock' => 0,
            'max_stock' => 0,
            'track_stock' => false,
            'tax_rate' => 0,
            'modifier_groups' => [$this->group->id],
            'modifier_overrides' => [$this->large->id => 2000],
            'units' => [],
        ])->assertRedirect(route('products.index'));

        $product->refresh();

        $this->assertNull($product->barcode);
        $this->assertSame('Teh Manis', $product->title);
        $this->assertDatabaseHas('product_modifier_overrides', [
            'product_id' => $product->id,
            'modifier_id' => $this->large->id,
            'price_delta' => 2000,
        ]);
    }

    public function test_duplicate_barcode_is_still_rejected(): void
    {
        Product::create([
            'title' => 'Produk Lama',
            'sku' => 'OLD-'.uniqid(),
            'barcode' => 'BC-DUP-1',
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 0,
            'tax_rate' => 0,
            'category_id' => $this->category->id,
        ]);

        $this->post(route('products.store'), [
            'barcode' => 'BC-DUP-1',
            'sku' => 'NEW-'.uniqid(),
            'title' => 'Produk Baru',
            'category_id' => $this->category->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 0,
            'tax_rate' => 0,
            'units' => [],
        ])->assertSessionHasErrors('barcode');
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=ProductModifierAdminTest`
Expected: FAIL — barcode is required and no modifier pivot rows are written.

- [ ] **Step 3: Add validation, defaults, and modifier sync to the controller**

In `app/Http/Controllers/Apps/ProductController.php`:

Add imports:

```php
use App\Models\ModifierGroup;
use App\Services\ModifierService;
```

Add the service to the constructor:

```php
    public function __construct(
        private readonly StockMutationService $stockMutationService,
        private readonly AuditLogService $auditLogService,
        private readonly OutletAccessService $outletAccessService,
        private readonly ModifierService $modifierService,
    ) {}
```

In `store()`, replace the barcode rule with:

```php
            'barcode' => 'nullable|string|max:255|unique:products,barcode',
```

Add these rules after `tax_rate` in `store()`:

```php
            'track_stock' => 'nullable|boolean',
            'modifier_groups' => 'nullable|array',
            'modifier_groups.*' => 'integer|exists:modifier_groups,id',
            'modifier_overrides' => 'nullable|array',
            'modifier_overrides.*' => 'nullable|integer',
```

Add `track_stock` to the create array:

```php
            'is_composite' => $request->boolean('is_composite'),
            'track_stock' => $request->boolean('track_stock', true),
        ]);
```

In `update()`, replace the barcode rule with:

```php
            'barcode' => 'nullable|string|max:255|unique:products,barcode,'.$product->id,
```

Add the same `track_stock` and modifier rules after `tax_rate` in `update()`.

Add `'track_stock' => $request->boolean('track_stock', true),` to both update arrays (the image branch and the no-image branch).

After the components/units sync in `store()`, add:

```php
        $this->syncModifiers($request, $product);
```

After the components/units sync in both `update()` branches, add:

```php
            $this->syncModifiers($request, $product);
```

Add this private method before `productAuditPayload()`:

```php
    private function syncModifiers(Request $request, Product $product): void
    {
        if ($request->has('modifier_groups')) {
            $this->modifierService->syncProductGroups($product, $request->input('modifier_groups', []));
        }

        if ($request->has('modifier_overrides')) {
            $this->modifierService->syncOverrides($product, $request->input('modifier_overrides', []));
        }
    }
```

- [ ] **Step 4: Provide modifier data to the product forms**

In `create()`, add this key to the `Inertia::render` array:

```php
            'modifierGroups' => ModifierGroup::with('modifiers')->orderBy('name')->get(),
```

In `edit()`, add these keys:

```php
            'modifierGroups' => ModifierGroup::with('modifiers')->orderBy('name')->get(),
            'productModifierGroups' => $product->modifierGroups()->pluck('modifier_groups.id'),
            'productModifierOverrides' => $product->modifierOverrides()->pluck('price_delta', 'modifier_id'),
```

- [ ] **Step 5: Run the tests**

Run: `php artisan test --filter=ProductModifierAdminTest`
Expected: PASS (3 tests).

Run the existing product coverage for regressions:

Run: `php artisan test --filter=Product`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
vendor/bin/pint
git add app/Http/Controllers/Apps/ProductController.php tests/Feature/Fnb/ProductModifierAdminTest.php
git commit -m "feat(fnb): manage modifiers and track_stock from product admin"
```

### Task 10: Modifier Library Admin — Routes, Permissions, Page

**Files:**
- Create: `app/Http/Controllers/Apps/ModifierController.php`
- Create: `resources/js/Pages/Dashboard/Modifiers/Index.jsx`
- Modify: `routes/web.php:32` (import) and `routes/web.php:417-432` (route block)
- Modify: `database/seeders/PermissionSeeder.php:182-185`
- Test: `tests/Feature/Fnb/ModifierAdminTest.php`

**Interfaces:**
- Produces: routes `modifiers.index`, `modifiers.groups.store`, `modifiers.groups.update`, `modifiers.groups.destroy`, `modifiers.options.store`, `modifiers.options.update`, `modifiers.options.destroy`.
- Produces: permissions `modifiers-access`, `modifiers-create`, `modifiers-edit`, `modifiers-delete`.
- Produces: `GET /dashboard/modifiers` Inertia page with prop `groups` (each group has `modifiers` and `products_count`).

- [ ] **Step 1: Write the failing test**

`tests/Feature/Fnb/ModifierAdminTest.php`:

```php
<?php

namespace Tests\Feature\Fnb;

use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModifierAdminTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected User $cashier;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([PermissionSeeder::class, RoleSeeder::class, UserSeeder::class]);

        $this->admin = User::where('email', 'arya@gmail.com')->firstOrFail();
        $this->admin->markEmailAsVerified();

        $this->cashier = User::where('email', 'cashier@gmail.com')->firstOrFail();
        $this->cashier->markEmailAsVerified();
    }

    public function test_admin_can_manage_groups_and_options(): void
    {
        $this->actingAs($this->admin)->post(route('modifiers.groups.store'), [
            'name' => 'Ukuran',
            'selection_type' => 'single',
            'min_select' => 1,
            'max_select' => 1,
            'sort_order' => 0,
            'is_active' => true,
        ])->assertRedirect();

        $group = ModifierGroup::where('name', 'Ukuran')->firstOrFail();

        $this->actingAs($this->admin)->post(route('modifiers.options.store'), [
            'modifier_group_id' => $group->id,
            'name' => 'Large',
            'price_delta' => 5000,
            'sort_order' => 0,
            'is_active' => true,
        ])->assertRedirect();

        $option = Modifier::where('name', 'Large')->firstOrFail();

        $this->actingAs($this->admin)->patch(route('modifiers.options.update', $option->id), [
            'modifier_group_id' => $group->id,
            'name' => 'Extra Large',
            'price_delta' => 8000,
            'sort_order' => 1,
            'is_active' => true,
        ])->assertRedirect();

        $this->assertSame('Extra Large', $option->fresh()->name);
        $this->assertSame(8000, (int) $option->fresh()->price_delta);

        $this->actingAs($this->admin)->delete(route('modifiers.groups.destroy', $group->id))
            ->assertRedirect();

        $this->assertDatabaseMissing('modifier_groups', ['id' => $group->id]);
        $this->assertDatabaseMissing('modifiers', ['id' => $option->id]);
    }

    public function test_cashier_cannot_manage_modifiers(): void
    {
        $this->actingAs($this->cashier)->get(route('modifiers.index'))->assertForbidden();

        $this->actingAs($this->cashier)->post(route('modifiers.groups.store'), [
            'name' => 'Ukuran',
            'selection_type' => 'single',
            'min_select' => 1,
            'max_select' => 1,
        ])->assertForbidden();
    }
}
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `php artisan test --filter=ModifierAdminTest`
Expected: FAIL — route `modifiers.index` is not defined.

- [ ] **Step 3: Add permissions**

In `database/seeders/PermissionSeeder.php`, insert before the `forgetCachedPermissions()` call:

```php
        // modifiers
        $create('modifiers-access');
        $create('modifiers-create');
        $create('modifiers-edit');
        $create('modifiers-delete');

```

- [ ] **Step 4: Create the controller**

`app/Http/Controllers/Apps/ModifierController.php`:

```php
<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ModifierController extends Controller
{
    public function index()
    {
        $groups = ModifierGroup::with(['modifiers' => fn ($query) => $query->orderBy('sort_order')->orderBy('name')])
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return Inertia::render('Dashboard/Modifiers/Index', [
            'groups' => $groups,
        ]);
    }

    public function storeGroup(Request $request)
    {
        ModifierGroup::create($this->groupPayload($request));

        return back()->with('success', 'Grup modifier berhasil ditambahkan.');
    }

    public function updateGroup(Request $request, ModifierGroup $modifierGroup)
    {
        $modifierGroup->update($this->groupPayload($request));

        return back()->with('success', 'Grup modifier berhasil diperbarui.');
    }

    public function destroyGroup(ModifierGroup $modifierGroup)
    {
        $modifierGroup->delete();

        return back()->with('success', 'Grup modifier berhasil dihapus.');
    }

    public function storeOption(Request $request)
    {
        Modifier::create($this->optionPayload($request));

        return back()->with('success', 'Opsi modifier berhasil ditambahkan.');
    }

    public function updateOption(Request $request, Modifier $modifier)
    {
        $modifier->update($this->optionPayload($request));

        return back()->with('success', 'Opsi modifier berhasil diperbarui.');
    }

    public function destroyOption(Modifier $modifier)
    {
        $modifier->delete();

        return back()->with('success', 'Opsi modifier berhasil dihapus.');
    }

    private function groupPayload(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'selection_type' => ['required', 'in:single,multiple'],
            'min_select' => ['nullable', 'integer', 'min:0'],
            'max_select' => ['nullable', 'integer', 'min:1'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        return [
            'name' => $validated['name'],
            'selection_type' => $validated['selection_type'],
            'min_select' => (int) ($validated['min_select'] ?? 0),
            'max_select' => $validated['selection_type'] === 'single'
                ? 1
                : (isset($validated['max_select']) ? (int) $validated['max_select'] : null),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active', true),
        ];
    }

    private function optionPayload(Request $request): array
    {
        $validated = $request->validate([
            'modifier_group_id' => ['required', 'exists:modifier_groups,id'],
            'name' => ['required', 'string', 'max:255'],
            'price_delta' => ['required', 'integer', 'min:-1000000', 'max:1000000'],
            'is_default' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        return [
            'modifier_group_id' => (int) $validated['modifier_group_id'],
            'name' => $validated['name'],
            'price_delta' => (int) $validated['price_delta'],
            'is_default' => $request->boolean('is_default'),
            'is_active' => $request->boolean('is_active', true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
        ];
    }
}
```

- [ ] **Step 5: Register the routes**

Add the import near the other `Apps` imports in `routes/web.php`:

```php
use App\Http\Controllers\Apps\ModifierController;
```

Insert this block after the dine-in orders block (after the `dine-orders.reject` route):

```php
    // modifier library
    Route::get('/modifiers', [ModifierController::class, 'index'])->middleware('permission:modifiers-access')->name('modifiers.index');
    Route::post('/modifiers/groups', [ModifierController::class, 'storeGroup'])->middleware('permission:modifiers-create')->name('modifiers.groups.store');
    Route::patch('/modifiers/groups/{modifierGroup}', [ModifierController::class, 'updateGroup'])->middleware('permission:modifiers-edit')->name('modifiers.groups.update');
    Route::delete('/modifiers/groups/{modifierGroup}', [ModifierController::class, 'destroyGroup'])->middleware('permission:modifiers-delete')->name('modifiers.groups.destroy');
    Route::post('/modifiers/options', [ModifierController::class, 'storeOption'])->middleware('permission:modifiers-create')->name('modifiers.options.store');
    Route::patch('/modifiers/options/{modifier}', [ModifierController::class, 'updateOption'])->middleware('permission:modifiers-edit')->name('modifiers.options.update');
    Route::delete('/modifiers/options/{modifier}', [ModifierController::class, 'destroyOption'])->middleware('permission:modifiers-delete')->name('modifiers.options.destroy');
```

- [ ] **Step 6: Create the page**

`resources/js/Pages/Dashboard/Modifiers/Index.jsx`:

```jsx
import React, { useState } from "react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head, router, useForm } from "@inertiajs/react";
import Button from "@/Components/Dashboard/Button";
import Input from "@/Components/Dashboard/Input";
import Modal from "@/Components/Dashboard/Modal";
import { useAuthorization } from "@/Utils/authorization";
import {
    IconAdjustments,
    IconCirclePlus,
    IconDatabaseOff,
    IconPencil,
    IconTrash,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

const formatDelta = (value) => {
    const amount = new Intl.NumberFormat("id-ID").format(Math.abs(value));
    return `${value >= 0 ? "+" : "-"}Rp${amount}`;
};

export default function Index({ groups }) {
    const { can } = useAuthorization();
    const canCreate = can("modifiers-create");
    const canEdit = can("modifiers-edit");
    const canDelete = can("modifiers-delete");

    const [groupModal, setGroupModal] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);
    const [optionModal, setOptionModal] = useState(false);
    const [editingOption, setEditingOption] = useState(null);
    const [optionGroupId, setOptionGroupId] = useState(null);

    const groupForm = useForm({
        name: "",
        selection_type: "single",
        min_select: 0,
        max_select: 1,
        sort_order: 0,
        is_active: true,
    });

    const optionForm = useForm({
        modifier_group_id: null,
        name: "",
        price_delta: 0,
        is_default: false,
        sort_order: 0,
        is_active: true,
    });

    const openCreateGroup = () => {
        setEditingGroup(null);
        groupForm.reset();
        groupForm.setData("sort_order", groups.length);
        setGroupModal(true);
    };

    const openEditGroup = (group) => {
        setEditingGroup(group);
        groupForm.setData({
            name: group.name,
            selection_type: group.selection_type,
            min_select: group.min_select,
            max_select: group.max_select ?? 0,
            sort_order: group.sort_order,
            is_active: group.is_active,
        });
        setGroupModal(true);
    };

    const submitGroup = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(editingGroup ? "Grup modifier diperbarui." : "Grup modifier ditambahkan.");
                setGroupModal(false);
            },
            onError: () => toast.error("Gagal menyimpan grup modifier."),
        };

        if (editingGroup) {
            groupForm.patch(route("modifiers.groups.update", editingGroup.id), options);
        } else {
            groupForm.post(route("modifiers.groups.store"), options);
        }
    };

    const openCreateOption = (group) => {
        setEditingOption(null);
        setOptionGroupId(group.id);
        optionForm.reset();
        optionForm.setData("modifier_group_id", group.id);
        setOptionModal(true);
    };

    const openEditOption = (group, option) => {
        setEditingOption(option);
        setOptionGroupId(group.id);
        optionForm.setData({
            modifier_group_id: group.id,
            name: option.name,
            price_delta: option.price_delta,
            is_default: option.is_default,
            sort_order: option.sort_order,
            is_active: option.is_active,
        });
        setOptionModal(true);
    };

    const submitOption = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(editingOption ? "Opsi modifier diperbarui." : "Opsi modifier ditambahkan.");
                setOptionModal(false);
            },
            onError: () => toast.error("Gagal menyimpan opsi modifier."),
        };

        if (editingOption) {
            optionForm.patch(route("modifiers.options.update", editingOption.id), options);
        } else {
            optionForm.post(route("modifiers.options.store"), options);
        }
    };

    const deleteGroup = (group) => {
        if (!confirm(`Hapus grup "${group.name}" beserta semua opsinya?`)) return;
        router.delete(route("modifiers.groups.destroy", group.id), {
            preserveScroll: true,
            onSuccess: () => toast.success("Grup modifier dihapus."),
            onError: () => toast.error("Gagal menghapus grup modifier."),
        });
    };

    const deleteOption = (option) => {
        if (!confirm(`Hapus opsi "${option.name}"?`)) return;
        router.delete(route("modifiers.options.destroy", option.id), {
            preserveScroll: true,
            onSuccess: () => toast.success("Opsi modifier dihapus."),
            onError: () => toast.error("Gagal menghapus opsi modifier."),
        });
    };

    return (
        <>
            <Head title="Modifier Menu" />

            <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Modifier Menu
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Grup opsi seperti ukuran, tingkat gula, dan topping untuk menu F&B.
                    </p>
                </div>
                {canCreate && (
                    <Button
                        type={"link"}
                        icon={<IconCirclePlus size={18} strokeWidth={1.5} />}
                        className={"bg-primary-500 hover:bg-primary-600 text-white shadow-lg shadow-primary-500/30"}
                        label={"Tambah Grup"}
                        onClick={openCreateGroup}
                    />
                )}
            </div>

            {groups.length > 0 ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {groups.map((group) => (
                        <div
                            key={group.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <IconAdjustments size={18} className="text-primary-500" strokeWidth={1.5} />
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                            {group.name}
                                        </h2>
                                        {!group.is_active && (
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                Nonaktif
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        {group.selection_type === "single" ? "Pilih satu" : "Pilih banyak"}
                                        {" · "}min {group.min_select}
                                        {group.max_select ? ` · maks ${group.max_select}` : ""}
                                        {" · "}dipakai {group.products_count} produk
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    {canEdit && (
                                        <button
                                            type="button"
                                            onClick={() => openEditGroup(group)}
                                            className="p-2 rounded-xl border bg-warning-100 border-warning-200 text-warning-600 hover:bg-warning-200 dark:bg-warning-900/50 dark:border-warning-800 dark:text-warning-400"
                                        >
                                            <IconPencil size={16} strokeWidth={1.5} />
                                        </button>
                                    )}
                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => deleteGroup(group)}
                                            className="p-2 rounded-xl border bg-danger-100 border-danger-200 text-danger-600 hover:bg-danger-200 dark:bg-danger-900/50 dark:border-danger-800 dark:text-danger-400"
                                        >
                                            <IconTrash size={16} strokeWidth={1.5} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 space-y-2">
                                {group.modifiers.length > 0 ? (
                                    group.modifiers.map((option) => (
                                        <div
                                            key={option.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-slate-800 dark:text-slate-200">
                                                    {option.name}
                                                </span>
                                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                    {formatDelta(option.price_delta)}
                                                </span>
                                                {option.is_default && (
                                                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-300">
                                                        Default
                                                    </span>
                                                )}
                                                {!option.is_active && (
                                                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                        Nonaktif
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex gap-1">
                                                {canEdit && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditOption(group, option)}
                                                        className="p-1.5 rounded-lg border bg-warning-100 border-warning-200 text-warning-600 hover:bg-warning-200 dark:bg-warning-900/50 dark:border-warning-800 dark:text-warning-400"
                                                    >
                                                        <IconPencil size={14} strokeWidth={1.5} />
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteOption(option)}
                                                        className="p-1.5 rounded-lg border bg-danger-100 border-danger-200 text-danger-600 hover:bg-danger-200 dark:bg-danger-900/50 dark:border-danger-800 dark:text-danger-400"
                                                    >
                                                        <IconTrash size={14} strokeWidth={1.5} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-slate-400 dark:text-slate-500">
                                        Belum ada opsi.
                                    </p>
                                )}
                            </div>

                            {canCreate && (
                                <button
                                    type="button"
                                    onClick={() => openCreateOption(group)}
                                    className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                                >
                                    <IconCirclePlus size={16} strokeWidth={1.5} />
                                    Tambah Opsi
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <IconDatabaseOff size={32} className="text-slate-400" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-1">
                        Belum Ada Grup Modifier
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Buat grup seperti Ukuran atau Topping untuk dipasang ke menu.
                    </p>
                    {canCreate && (
                        <Button
                            type={"link"}
                            icon={<IconCirclePlus size={18} />}
                            className={"bg-primary-500 hover:bg-primary-600 text-white"}
                            label={"Tambah Grup"}
                            onClick={openCreateGroup}
                        />
                    )}
                </div>
            )}

            <Modal
                show={groupModal}
                onClose={() => setGroupModal(false)}
                title={editingGroup ? "Edit Grup Modifier" : "Tambah Grup Modifier"}
            >
                <form onSubmit={submitGroup} className="space-y-4">
                    <Input
                        label="Nama Grup"
                        value={groupForm.data.name}
                        onChange={(event) => groupForm.setData("name", event.target.value)}
                        errors={groupForm.errors.name}
                        placeholder="Contoh: Ukuran, Level Gula, Topping"
                        required
                    />
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Tipe Pilihan
                        </label>
                        <select
                            value={groupForm.data.selection_type}
                            onChange={(event) => groupForm.setData("selection_type", event.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                        >
                            <option value="single">Pilih satu</option>
                            <option value="multiple">Pilih banyak</option>
                        </select>
                        {groupForm.errors.selection_type && (
                            <p className="mt-1 text-sm text-danger-500">{groupForm.errors.selection_type}</p>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            label="Minimal Dipilih"
                            type="number"
                            min="0"
                            value={groupForm.data.min_select}
                            onChange={(event) => groupForm.setData("min_select", parseInt(event.target.value) || 0)}
                            errors={groupForm.errors.min_select}
                        />
                        <Input
                            label="Maksimal Dipilih"
                            type="number"
                            min="1"
                            disabled={groupForm.data.selection_type === "single"}
                            value={groupForm.data.max_select}
                            onChange={(event) => groupForm.setData("max_select", parseInt(event.target.value) || 1)}
                            errors={groupForm.errors.max_select}
                        />
                    </div>
                    <Input
                        label="Urutan"
                        type="number"
                        min="0"
                        value={groupForm.data.sort_order}
                        onChange={(event) => groupForm.setData("sort_order", parseInt(event.target.value) || 0)}
                        errors={groupForm.errors.sort_order}
                    />
                    <label className="flex items-center gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={groupForm.data.is_active}
                            onChange={(event) => groupForm.setData("is_active", event.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            Grup aktif
                        </span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button type={"button"} label={"Batal"} onClick={() => setGroupModal(false)} />
                        <Button
                            type={"submit"}
                            label={editingGroup ? "Perbarui" : "Simpan"}
                            disabled={groupForm.processing}
                            className={"bg-primary-500 hover:bg-primary-600 text-white"}
                        />
                    </div>
                </form>
            </Modal>

            <Modal
                show={optionModal}
                onClose={() => setOptionModal(false)}
                title={editingOption ? "Edit Opsi Modifier" : "Tambah Opsi Modifier"}
            >
                <form onSubmit={submitOption} className="space-y-4">
                    <Input
                        label="Nama Opsi"
                        value={optionForm.data.name}
                        onChange={(event) => optionForm.setData("name", event.target.value)}
                        errors={optionForm.errors.name}
                        placeholder="Contoh: Large, Less Sugar, Boba"
                        required
                    />
                    <Input
                        label="Selisih Harga (Rp)"
                        type="number"
                        value={optionForm.data.price_delta}
                        onChange={(event) => optionForm.setData("price_delta", parseInt(event.target.value) || 0)}
                        errors={optionForm.errors.price_delta}
                        placeholder="Contoh: 5000 atau -2000"
                    />
                    <Input
                        label="Urutan"
                        type="number"
                        min="0"
                        value={optionForm.data.sort_order}
                        onChange={(event) => optionForm.setData("sort_order", parseInt(event.target.value) || 0)}
                        errors={optionForm.errors.sort_order}
                    />
                    <label className="flex items-center gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={optionForm.data.is_default}
                            onChange={(event) => optionForm.setData("is_default", event.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            Terpilih otomatis
                        </span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={optionForm.data.is_active}
                            onChange={(event) => optionForm.setData("is_active", event.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            Opsi aktif
                        </span>
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button type={"button"} label={"Batal"} onClick={() => setOptionModal(false)} />
                        <Button
                            type={"submit"}
                            label={editingOption ? "Perbarui" : "Simpan"}
                            disabled={optionForm.processing}
                            className={"bg-primary-500 hover:bg-primary-600 text-white"}
                        />
                    </div>
                </form>
            </Modal>
        </>
    );
}

Index.layout = (page) => <DashboardLayout children={page} />;
```

- [ ] **Step 7: Run the tests and build**

Run: `php artisan test --filter=ModifierAdminTest`
Expected: PASS (2 tests).

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds.

- [ ] **Step 8: Commit**

```bash
vendor/bin/pint
git add app/Http/Controllers/Apps/ModifierController.php resources/js/Pages/Dashboard/Modifiers/Index.jsx routes/web.php database/seeders/PermissionSeeder.php tests/Feature/Fnb/ModifierAdminTest.php
git commit -m "feat(fnb): add modifier library admin and permissions"
```

### Task 11: Product Form UI — track_stock, Optional Barcode, Modifier Attach

**Files:**
- Create: `resources/js/Components/Dashboard/ModifierSelector.jsx`
- Modify: `resources/js/Pages/Dashboard/Products/Create.jsx`
- Modify: `resources/js/Pages/Dashboard/Products/Edit.jsx`

**Interfaces:**
- Consumes: `modifierGroups` prop from Task 9 (`ModifierGroup::with('modifiers')`) and `productModifierGroups` / `productModifierOverrides` on edit.
- Produces: form fields `track_stock` (boolean), `modifier_groups` (array of group ids), `modifier_overrides` (object modifierId → integer delta). Empty override inputs delete their key so no `""` is ever submitted.

- [ ] **Step 1: Create the shared selector component**

`resources/js/Components/Dashboard/ModifierSelector.jsx`:

```jsx
import React from "react";
import { IconAdjustments } from "@tabler/icons-react";

const formatDelta = (value) => {
    const amount = new Intl.NumberFormat("id-ID").format(Math.abs(Number(value) || 0));
    return `${Number(value) >= 0 ? "+" : "-"}Rp${amount}`;
};

export default function ModifierSelector({
    groups = [],
    selectedGroups = [],
    overrides = {},
    onChangeGroups,
    onChangeOverride,
    error,
}) {
    if (groups.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500 dark:text-slate-400">
                Belum ada grup modifier. Buat grup terlebih dahulu di menu Modifier.
            </div>
        );
    }

    const toggleGroup = (groupId) => {
        const next = selectedGroups.includes(groupId)
            ? selectedGroups.filter((id) => id !== groupId)
            : [...selectedGroups, groupId];

        onChangeGroups(next);
    };

    return (
        <div className="space-y-3">
            {groups.map((group) => {
                const attached = selectedGroups.includes(group.id);

                return (
                    <div
                        key={group.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                    >
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={attached}
                                onChange={() => toggleGroup(group.id)}
                                className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                            />
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {group.name}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {group.selection_type === "single" ? "Pilih satu" : "Pilih banyak"}
                            </span>
                        </label>

                        {attached && (
                            <div className="mt-3 space-y-2 pl-7">
                                {(group.modifiers || []).map((option) => (
                                    <div
                                        key={option.id}
                                        className="flex flex-wrap items-center justify-between gap-3"
                                    >
                                        <div className="flex items-center gap-2">
                                            <IconAdjustments
                                                size={14}
                                                strokeWidth={1.5}
                                                className="text-slate-400"
                                            />
                                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                                {option.name}
                                            </span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {formatDelta(option.price_delta)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <label className="text-xs text-slate-500 dark:text-slate-400">
                                                Harga khusus
                                            </label>
                                            <input
                                                type="number"
                                                value={overrides[option.id] ?? ""}
                                                onChange={(event) =>
                                                    onChangeOverride(option.id, event.target.value)
                                                }
                                                placeholder={String(option.price_delta)}
                                                className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-sm text-slate-900 dark:text-slate-100"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })}

            {error && <p className="text-sm text-danger-500">{error}</p>}
        </div>
    );
}
```

- [ ] **Step 2: Wire the selector into the create form**

In `resources/js/Pages/Dashboard/Products/Create.jsx`:

Add the import:

```jsx
import ModifierSelector from "@/Components/Dashboard/ModifierSelector";
```

Change the component signature to accept the new prop:

```jsx
export default function Create({ categories, products, units = [], modifierGroups = [] }) {
```

Add these keys to the `useForm` initial data:

```jsx
        track_stock: true,
        modifier_groups: [],
        modifier_overrides: {},
```

Add this helper next to the other handlers:

```jsx
    const handleModifierOverride = (modifierId, value) => {
        setData((current) => {
            const next = { ...current.modifier_overrides };

            if (value === "") {
                delete next[modifierId];
            } else {
                next[modifierId] = parseInt(value) || 0;
            }

            return { ...current, modifier_overrides: next };
        });
    };
```

Update the barcode block so it reads as optional:

```jsx
                                <Input
                                    type="text"
                                    label="Barcode"
                                    value={data.barcode}
                                    onChange={(e) =>
                                        setData("barcode", e.target.value)
                                    }
                                    errors={errors.barcode}
                                    placeholder="Masukkan kode produk"
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Opsional untuk menu F&B yang tidak memakai barcode.
                                </p>
```

Disable the stock input when stock tracking is off:

```jsx
                                <Input
                                    type="number"
                                    label="Stok"
                                    value={data.is_composite ? "" : data.stock}
                                    disabled={data.is_composite || !data.track_stock}
                                    onChange={(e) =>
                                        setData("stock", e.target.value)
                                    }
                                    errors={errors.stock}
                                    placeholder={
                                        data.is_composite
                                            ? "Dari stok komponen"
                                            : "0"
                                    }
                                />
```

Add the track-stock toggle inside the Pricing & Stock card, directly after the composite checkbox block:

```jsx
                    <label className="flex items-start gap-3 cursor-pointer mt-4">
                        <input
                            type="checkbox"
                            checked={data.track_stock}
                            onChange={(e) => setData("track_stock", e.target.checked)}
                            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                        />
                        <span>
                            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                                Lacak stok
                            </span>
                            <span className="block text-xs text-slate-500 dark:text-slate-400">
                                Matikan untuk menu F&B yang tidak perlu dihitung stoknya.
                            </span>
                        </span>
                    </label>
```

Insert this modifier card after the Pricing & Stock card closes and before the tax card:

```jsx
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                        <div className="mb-4">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                Modifier
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Pilih grup opsi yang tersedia untuk produk ini. Harga khusus menimpa
                                harga global opsi.
                            </p>
                        </div>

                        <ModifierSelector
                            groups={modifierGroups}
                            selectedGroups={data.modifier_groups}
                            overrides={data.modifier_overrides}
                            onChangeGroups={(groups) => setData("modifier_groups", groups)}
                            onChangeOverride={handleModifierOverride}
                            errors={errors.modifier_groups}
                        />
                    </div>
```

Replace `submitCompositeAware` with a version that sends the new fields:

```jsx
    const submitCompositeAware = (e) => {
        e.preventDefault();

        transform((current) => ({
            ...current,
            sell_price: current.is_composite ? 0 : current.sell_price,
            stock: current.is_composite ? 0 : current.stock,
        }));

        post(route("products.store"), {
            onSuccess: () => toast.success("Produk berhasil ditambahkan."),
            onError: () => toast.error("Gagal menambahkan produk."),
        });
    };
```

- [ ] **Step 3: Wire the selector into the edit form**

In `resources/js/Pages/Dashboard/Products/Edit.jsx`:

Add the import:

```jsx
import ModifierSelector from "@/Components/Dashboard/ModifierSelector";
```

Change the signature:

```jsx
export default function Edit({
    categories,
    product,
    products = [],
    units = [],
    modifierGroups = [],
    productModifierGroups = [],
    productModifierOverrides = {},
}) {
```

Add these keys to the `useForm` initial data:

```jsx
        track_stock: product.track_stock ?? true,
        modifier_groups: productModifierGroups || [],
        modifier_overrides: productModifierOverrides || {},
```

Add the override helper:

```jsx
    const handleModifierOverride = (modifierId, value) => {
        setData((current) => {
            const next = { ...current.modifier_overrides };

            if (value === "") {
                delete next[modifierId];
            } else {
                next[modifierId] = parseInt(value) || 0;
            }

            return { ...current, modifier_overrides: next };
        });
    };
```

Change the barcode block to optional:

```jsx
                                <Input
                                    type="text"
                                    label="Barcode"
                                    value={data.barcode}
                                    onChange={(e) =>
                                        setData("barcode", e.target.value)
                                    }
                                    errors={errors.barcode}
                                    placeholder="Kode produk"
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Opsional untuk menu F&B yang tidak memakai barcode.
                                </p>
```

Add the track-stock toggle next to the composite toggle, using the same markup as in Step 2 but with `data.track_stock`.

Insert the modifier card after the min/max stock card:

```jsx
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                        <div className="mb-4">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                Modifier
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Pilih grup opsi yang tersedia untuk produk ini. Harga khusus menimpa
                                harga global opsi.
                            </p>
                        </div>

                        <ModifierSelector
                            groups={modifierGroups}
                            selectedGroups={data.modifier_groups}
                            overrides={data.modifier_overrides}
                            onChangeGroups={(groups) => setData("modifier_groups", groups)}
                            onChangeOverride={handleModifierOverride}
                            errors={errors.modifier_groups}
                        />
                    </div>
```

- [ ] **Step 4: Build**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds with no unknown-import errors.

- [ ] **Step 5: Commit**

```bash
git add resources/js/Components/Dashboard/ModifierSelector.jsx resources/js/Pages/Dashboard/Products/Create.jsx resources/js/Pages/Dashboard/Products/Edit.jsx
git commit -m "feat(fnb): attach modifier groups and track_stock in product forms"
```

### Task 12: POS — Modifier Modal, Grid Routing, Cart Rendering

**Files:**
- Create: `resources/js/Components/POS/ModifierModal.jsx`
- Modify: `resources/js/Components/POS/ProductGrid.jsx`
- Modify: `resources/js/Components/POS/CartPanel.jsx`
- Modify: `resources/js/Pages/Dashboard/Transactions/Index.jsx`

**Interfaces:**
- Consumes: product payload `has_modifiers`, `track_stock`, `modifier_groups` from Task 4 (groups expose `options`).
- Consumes: `POST transactions.addToCart` accepting `modifier_ids[]` and `note` from Task 4.
- Produces: `onSelectModifiers(product, unit)` prop on `ProductGrid`; `ModifierModal` calls `onConfirm({ product, unit, modifierIds, note })`.

- [ ] **Step 1: Create the modal**

`resources/js/Components/POS/ModifierModal.jsx`:

```jsx
import React, { useEffect, useMemo, useState } from "react";
import { IconX } from "@tabler/icons-react";

const formatPrice = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
    }).format(Number(value) || 0);

const groupsFor = (product) => product?.modifier_groups || [];

export default function ModifierModal({ show, product, unit, onClose, onConfirm }) {
    const groups = useMemo(() => groupsFor(product), [product]);
    const [selected, setSelected] = useState({});
    const [note, setNote] = useState("");

    useEffect(() => {
        if (!show || !product) return;

        const initial = {};

        groups.forEach((group) => {
            const options = group.options ?? group.modifiers ?? [];
            const defaults = options.filter((option) => option.is_default).map((option) => option.id);
            initial[group.id] = defaults.slice(0, group.selection_type === "single" ? 1 : options.length);
        });

        setSelected(initial);
        setNote("");
    }, [show, product, groups]);

    if (!show || !product) return null;

    const basePrice = Number(unit?.sell_price ?? product.sell_price ?? 0);
    const selectedIds = Object.values(selected).flat();
    const delta = selectedIds.reduce((total, id) => {
        const option = groups
            .flatMap((group) => group.options ?? group.modifiers ?? [])
            .find((candidate) => candidate.id === id);

        return total + Number(option?.price_delta || 0);
    }, 0);

    const isValid = groups.every((group) => {
        const count = (selected[group.id] || []).length;
        const min = Number(group.min_select || 0);
        const max = group.selection_type === "single" ? 1 : group.max_select;

        return count >= min && (max === null || max === undefined || count <= Number(max));
    });

    const toggle = (group, optionId) => {
        setSelected((current) => {
            const groupSelection = current[group.id] || [];

            if (group.selection_type === "single") {
                return { ...current, [group.id]: [optionId] };
            }

            const max = group.max_select === null ? null : Number(group.max_select);

            if (groupSelection.includes(optionId)) {
                return {
                    ...current,
                    [group.id]: groupSelection.filter((id) => id !== optionId),
                };
            }

            if (max !== null && groupSelection.length >= max) {
                return current;
            }

            return { ...current, [group.id]: [...groupSelection, optionId] };
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <div className="absolute inset-0 bg-slate-900/60" onClick={onClose} />

            <div className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                            {product.title}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {formatPrice(basePrice)}
                            {unit?.code ? ` · ${unit.code}` : ""}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Tutup"
                    >
                        <IconX size={20} strokeWidth={1.5} />
                    </button>
                </div>

                <div className="mt-5 space-y-5">
                    {groups.map((group) => {
                        const options = group.options ?? group.modifiers ?? [];
                        const max = group.selection_type === "single" ? 1 : group.max_select;

                        return (
                            <div key={group.id}>
                                <div className="flex items-center gap-2 mb-2">
                                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                        {group.name}
                                    </h3>
                                    {Number(group.min_select) > 0 && (
                                        <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-danger-100 text-danger-700 dark:bg-danger-900/50 dark:text-danger-300">
                                            Wajib
                                        </span>
                                    )}
                                    {group.selection_type === "multiple" && max ? (
                                        <span className="text-xs text-slate-400">
                                            maks {max}
                                        </span>
                                    ) : null}
                                </div>

                                <div className="space-y-2">
                                    {options.map((option) => {
                                        const checked = (selected[group.id] || []).includes(option.id);
                                        const atLimit =
                                            group.selection_type === "multiple" &&
                                            max !== null &&
                                            max !== undefined &&
                                            (selected[group.id] || []).length >= Number(max) &&
                                            !checked;

                                        return (
                                            <label
                                                key={option.id}
                                                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 cursor-pointer ${
                                                    checked
                                                        ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                                                        : "border-slate-200 dark:border-slate-800"
                                                } ${atLimit ? "opacity-50 cursor-not-allowed" : ""}`}
                                            >
                                                <span className="flex items-center gap-2">
                                                    <input
                                                        type={group.selection_type === "single" ? "radio" : "checkbox"}
                                                        name={`group-${group.id}`}
                                                        checked={checked}
                                                        disabled={atLimit}
                                                        onChange={() => toggle(group, option.id)}
                                                        className="w-4 h-4 text-primary-500 focus:ring-primary-500"
                                                    />
                                                    <span className="text-sm text-slate-800 dark:text-slate-200">
                                                        {option.name}
                                                    </span>
                                                </span>
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {Number(option.price_delta) === 0
                                                        ? ""
                                                        : `${Number(option.price_delta) > 0 ? "+" : "-"}${formatPrice(Math.abs(Number(option.price_delta)))}`}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Catatan
                        </label>
                        <textarea
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            rows={2}
                            maxLength={255}
                            placeholder="Contoh: tanpa es, gula setengah"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                        />
                    </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Total</p>
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                            {formatPrice(basePrice + delta)}
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={!isValid}
                        onClick={() =>
                            onConfirm({
                                product,
                                unit,
                                modifierIds: selectedIds,
                                note: note.trim() === "" ? null : note.trim(),
                            })
                        }
                        className="rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Tambah ke Keranjang
                    </button>
                </div>
            </div>
        </div>
    );
}
```

- [ ] **Step 2: Route grid clicks through the modal**

In `resources/js/Components/POS/ProductGrid.jsx`, change `ProductCard` to accept the new callback:

```jsx
function ProductCard({ product, onAddToCart, onSelectModifiers, isAdding }) {
```

Replace the stock calculation with:

```jsx
    const tracksStock = product.track_stock !== false;
    const hasStock = !tracksStock || Number(product.stock) > 0;
    const lowStock = tracksStock && Number(product.stock) > 0 && Number(product.stock) <= 5;
```

Replace the image button handler:

```jsx
                            onClick={() => {
                                if (!hasStock || isAdding) return;
                                if (product.has_modifiers && onSelectModifiers) {
                                    onSelectModifiers(product, selectedUnit);
                                    return;
                                }
                                onAddToCart(product, selectedUnit);
                            }}
```

Thread the prop through the grid component and the card render:

```jsx
export default function ProductGrid({
    products,
    categories,
    selectedCategory,
    onCategoryChange,
    searchQuery,
    onSearchChange,
    onSearch,
    isSearching,
    onAddToCart,
    onSelectModifiers,
    addingProductId,
    searchInputRef,
}) {
```

```jsx
                        <ProductCard
                            key={product.id}
                            product={product}
                            onAddToCart={onAddToCart}
                            onSelectModifiers={onSelectModifiers}
                            isAdding={addingProductId === product.id}
                        />
```

- [ ] **Step 3: Render modifiers and notes in the cart**

In `resources/js/Components/POS/CartPanel.jsx`, replace the unit-price line inside `CartItem`:

```jsx
    const unitPrice = quantity > 0 ? itemPrice / quantity : 0;
```

After the product title, render modifier and note lines:

```jsx
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {item.product?.title}
                                </p>

                                {(item.modifiers || []).map((modifier, index) => (
                                    <p
                                        key={`${modifier.id ?? modifier.name}-${index}`}
                                        className="text-[11px] text-slate-500 dark:text-slate-400"
                                    >
                                        + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                                        {modifier.name}
                                        {Number(modifier.price_delta) !== 0
                                            ? ` (${Number(modifier.price_delta) > 0 ? "+" : "-"}${formatPrice(Math.abs(Number(modifier.price_delta)))})`
                                            : ""}
                                    </p>
                                ))}

                                {item.note && (
                                    <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                                        Catatan: {item.note}
                                    </p>
                                )}

                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {formatPrice(unitPrice)} × {item.qty}
                                </p>
                            </div>
```

- [ ] **Step 4: Wire the modal into the POS page**

In `resources/js/Pages/Dashboard/Transactions/Index.jsx`:

Add the import:

```jsx
import ModifierModal from "@/Components/POS/ModifierModal";
```

Add state near the other modal state:

```jsx
    const [modifierTarget, setModifierTarget] = useState(null);
```

Replace `handleAddToCart` with a version that accepts extras and sends the new fields:

```jsx
    const handleAddToCart = async (product, unit = null, extras = {}) => {
        if (!product?.id) return;

        setAddingProductId(product.id);

        router.post(
            route("transactions.addToCart"),
            {
                product_id: product.id,
                sell_price: unit ? unit.sell_price : product.sell_price,
                qty: 1,
                unit_id: unit ? unit.unit_id : undefined,
                modifier_ids: extras.modifier_ids ?? [],
                note: extras.note ?? null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`${product.title}${unit ? ` (${unit.code})` : ""} ditambahkan`);
                    setAddingProductId(null);
                },
                onError: (errors) => {
                    toast.error(errors?.message || "Gagal menambahkan produk");
                    setAddingProductId(null);
                },
            }
        );
    };
```

Add the selection handlers:

```jsx
    const handleSelectModifiers = (product, unit = null) => {
        setModifierTarget({ product, unit });
    };

    const handleConfirmModifiers = ({ product, unit, modifierIds, note }) => {
        handleAddToCart(product, unit, { modifier_ids: modifierIds, note });
        setModifierTarget(null);
    };
```

Pass the callback to the grid:

```jsx
                    <ProductGrid
                        products={products}
                        categories={categories}
                        selectedCategory={selectedCategory}
                        onCategoryChange={setSelectedCategory}
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        onSearch={handleSearch}
                        isSearching={isSearching}
                        onAddToCart={handleAddToCart}
                        onSelectModifiers={handleSelectModifiers}
                        addingProductId={addingProductId}
                        searchInputRef={searchInputRef}
                    />
```

Render the modal near the other modals at the end of the page JSX:

```jsx
            <ModifierModal
                show={Boolean(modifierTarget)}
                product={modifierTarget?.product}
                unit={modifierTarget?.unit}
                onClose={() => setModifierTarget(null)}
                onConfirm={handleConfirmModifiers}
            />
```

- [ ] **Step 5: Build and smoke-check**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds.

Manual check in the POS page: a product with `has_modifiers` opens the modal, total updates with option deltas, confirm adds a cart line showing modifier lines and note; a product without modifiers still adds directly; a `track_stock=false` product with stock 0 remains clickable.

- [ ] **Step 6: Commit**

```bash
git add resources/js/Components/POS/ModifierModal.jsx resources/js/Components/POS/ProductGrid.jsx resources/js/Components/POS/CartPanel.jsx resources/js/Pages/Dashboard/Transactions/Index.jsx
git commit -m "feat(fnb): add POS modifier picker and cart modifier display"
```

### Task 13: Dine-In Self-Order UI — Modifier Selection

**Files:**
- Modify: `resources/js/Pages/Public/DineMenu.jsx`

**Interfaces:**
- Consumes: `ModifierModal` from Task 12 and the product payload from Task 8 (`has_modifiers`, `modifier_groups[]` with `modifiers[]`).
- Produces: cart lines shaped `{ product_id, qty, note, modifier_ids[] }`; `POST dine-order.store` already accepts this shape.

- [ ] **Step 1: Import the modal and add the helpers**

At the top of `resources/js/Pages/Public/DineMenu.jsx`:

```jsx
import ModifierModal from "@/Components/POS/ModifierModal";
```

Inside the component, add:

```jsx
    const [modalProduct, setModalProduct] = useState(null);

    const optionsFor = (product) =>
        (product?.modifier_groups || []).flatMap(
            (group) => group.modifiers ?? group.options ?? []
        );

    const lineKey = (productId, modifierIds) =>
        `${productId}:${[...(modifierIds || [])].sort((a, b) => a - b).join(",")}`;

    const priceForLine = (item) => {
        const product = products.find((candidate) => candidate.id === item.product_id);
        if (!product) return 0;

        const delta = (item.modifier_ids || []).reduce((total, id) => {
            const option = optionsFor(product).find((candidate) => candidate.id === id);
            return total + Number(option?.price_delta || 0);
        }, 0);

        return (Number(product.sell_price) + delta) * Number(item.qty);
    };
```

- [ ] **Step 2: Replace the cart mutation functions**

Replace `addItem`, `removeItem`, `cartTotal`, and `getQty` with:

```jsx
    const addLine = (productId, modifierIds = [], note = "") => {
        setCart((current) => {
            const key = lineKey(productId, modifierIds);
            const index = current.findIndex(
                (item) =>
                    lineKey(item.product_id, item.modifier_ids) === key &&
                    (item.note || "") === note
            );

            if (index >= 0) {
                const next = [...current];
                next[index] = { ...next[index], qty: next[index].qty + 1 };
                return next;
            }

            return [...current, { product_id: productId, qty: 1, note, modifier_ids: modifierIds }];
        });
    };

    const addItem = (product) => {
        if (product.has_modifiers) {
            setModalProduct(product);
            return;
        }

        addLine(product.id, [], "");
    };

    const removeItem = (line) => {
        setCart((current) => {
            const key = lineKey(line.product_id, line.modifier_ids);
            const index = current.findIndex(
                (item) =>
                    lineKey(item.product_id, item.modifier_ids) === key &&
                    (item.note || "") === (line.note || "")
            );

            if (index < 0) return current;

            const next = [...current];

            if (next[index].qty > 1) {
                next[index] = { ...next[index], qty: next[index].qty - 1 };
            } else {
                next.splice(index, 1);
            }

            return next;
        });
    };

    const cartTotal = () => cart.reduce((total, item) => total + priceForLine(item), 0);

    const getQty = (productId) =>
        cart
            .filter((item) => item.product_id === productId)
            .reduce((total, item) => total + Number(item.qty), 0);
```

- [ ] **Step 3: Render modifier lines and per-line steppers in the cart modal**

Replace the cart list item body so each line shows its options and controls that exact line:

```jsx
                                    <div key={`${item.product_id}-${(item.modifier_ids || []).join("-")}-${item.note || ""}`} className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-slate-900">
                                                {products.find((p) => p.id === item.product_id)?.title}
                                            </p>
                                            {(item.modifier_ids || []).length > 0 && (
                                                <p className="text-xs text-slate-500">
                                                    {optionsFor(products.find((p) => p.id === item.product_id))
                                                        .filter((option) => item.modifier_ids.includes(option.id))
                                                        .map((option) => option.name)
                                                        .join(", ")}
                                                </p>
                                            )}
                                            {item.note && (
                                                <p className="text-xs italic text-slate-500">
                                                    Catatan: {item.note}
                                                </p>
                                            )}
                                            <p className="text-xs text-slate-500">
                                                Rp{new Intl.NumberFormat("id-ID").format(priceForLine(item) / item.qty)} × {item.qty}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item)}
                                                className="w-7 h-7 rounded-lg border border-slate-200 text-slate-600"
                                            >
                                                −
                                            </button>
                                            <span className="text-sm font-medium w-5 text-center">
                                                {item.qty}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => addLine(item.product_id, item.modifier_ids || [], item.note || "")}
                                                className="w-7 h-7 rounded-lg border border-slate-200 text-slate-600"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
```

Update the product card stepper so its minus button targets the first matching line:

```jsx
                                        <button
                                            type="button"
                                            onClick={() => removeItem(cart.find((item) => item.product_id === product.id))}
                                            className="..."
                                        >
                                            −
                                        </button>
```

- [ ] **Step 4: Mount the modal and confirm into a line**

Add near the existing dialogs at the end of the JSX:

```jsx
            <ModifierModal
                show={Boolean(modalProduct)}
                product={modalProduct}
                unit={null}
                onClose={() => setModalProduct(null)}
                onConfirm={({ product, modifierIds, note }) => {
                    addLine(product.id, modifierIds, note || "");
                    setModalProduct(null);
                }}
            />
```

- [ ] **Step 5: Build and verify the payload**

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds.

Manual check: a product with groups opens the sheet; confirming adds a cart line with its options; two lines of the same product with different options stay separate; submission from the browser devtools shows `items[].modifier_ids`.

- [ ] **Step 6: Commit**

```bash
git add resources/js/Pages/Public/DineMenu.jsx
git commit -m "feat(fnb): support modifier selection in dine-in self-order"
```

### Task 14: Print Modifiers and Notes

**Files:**
- Modify: `app/Services/ThermalPrintService.php:34-46`
- Modify: `resources/js/Pages/Dashboard/Transactions/Print.jsx:714-754`
- Modify: `resources/views/pdf/invoice.blade.php:243-264`
- Modify: `resources/views/pdf/receipt_58.blade.php:52-69`
- Modify: `resources/views/pdf/receipt_80.blade.php:66-83`

**Interfaces:**
- Consumes: `TransactionDetail::modifiers()` and `note` from Task 7; `DineOrderService` writes the same rows from Task 8.

- [ ] **Step 1: Thermal printer**

In `app/Services/ThermalPrintService.php`, before the `foreach ($transaction->details ...)` loop:

```php
        $transaction->loadMissing(['details.product', 'details.modifiers']);
```

Inside the loop, after `$lines[] = $this->left($title, $maxWidth);`, add:

```php
            foreach ($detail->modifiers as $modifier) {
                $delta = (int) $modifier->price_delta;
                $suffix = $delta === 0
                    ? ''
                    : ' (' . ($delta > 0 ? '+' : '-') . number_format(abs($delta), 0, ',', '.') . ')';

                $lines[] = $this->left('  + ' . mb_substr($modifier->name, 0, $maxWidth - 6) . $suffix, $maxWidth);
            }

            if ($detail->note) {
                $lines[] = $this->left('  Catatan: ' . mb_substr($detail->note, 0, $maxWidth - 12), $maxWidth);
            }
```

- [ ] **Step 2: Web print page**

In `resources/js/Pages/Dashboard/Transactions/Print.jsx`, inside the item map, after the product title and promo paragraph, add:

```jsx
                                    {(item.modifiers || []).map((modifier, index) => (
                                        <p
                                            key={`${modifier.name}-${index}`}
                                            className="text-xs text-slate-500"
                                        >
                                            + {modifier.group_name ? `${modifier.group_name}: ` : ""}
                                            {modifier.name}
                                            {Number(modifier.price_delta) !== 0
                                                ? ` (${Number(modifier.price_delta) > 0 ? "+" : "-"}Rp${new Intl.NumberFormat("id-ID").format(Math.abs(Number(modifier.price_delta)))})`
                                                : ""}
                                        </p>
                                    ))}

                                    {item.note && (
                                        <p className="text-xs italic text-slate-500">
                                            Catatan: {item.note}
                                        </p>
                                    )}
```

- [ ] **Step 3: PDF invoice**

In `resources/views/pdf/invoice.blade.php`, inside the detail loop after the product title block, add:

```blade
                    @if ($detail->modifiers->isNotEmpty())
                        @foreach ($detail->modifiers as $modifier)
                            <div style="font-size: 10px; color: #6b7280; padding-left: 8px;">
                                + {{ $modifier->name }}@if ((int) $modifier->price_delta !== 0) ({{ (int) $modifier->price_delta > 0 ? '+' : '-' }}Rp{{ number_format(abs((int) $modifier->price_delta), 0, ',', '.') }})@endif
                            </div>
                        @endforeach
                    @endif
                    @if ($detail->note)
                        <div style="font-size: 10px; color: #6b7280; font-style: italic; padding-left: 8px;">
                            Catatan: {{ $detail->note }}
                        </div>
                    @endif
```

- [ ] **Step 4: PDF receipts 58 mm and 80 mm**

In `resources/views/pdf/receipt_58.blade.php`, inside the items loop after the title line:

```blade
        @foreach ($detail->modifiers as $modifier)
            <div style="font-size: 9px; padding-left: 6px;">
                + {{ $modifier->name }}@if ((int) $modifier->price_delta !== 0) ({{ (int) $modifier->price_delta > 0 ? '+' : '-' }}Rp{{ number_format(abs((int) $modifier->price_delta), 0, ',', '.') }})@endif
            </div>
        @endforeach
        @if ($detail->note)
            <div style="font-size: 9px; font-style: italic; padding-left: 6px;">
                Catatan: {{ $detail->note }}
            </div>
        @endif
```

Repeat the same block in `resources/views/pdf/receipt_80.blade.php` inside its items loop, using `font-size: 10px;` instead of `9px`.

- [ ] **Step 5: Verify**

Run: `php artisan test --filter=CheckoutModifierTest`
Expected: PASS.

Run: `PUPPETEER_SKIP_DOWNLOAD=true npm run build`
Expected: build succeeds.

Manual check: complete a sale with a modifier and a note, then verify the thermal preview (if hardware is unavailable, inspect the text lines produced by `ThermalPrintService`), the web print page, and a generated PDF receipt all show the option and note.

- [ ] **Step 6: Commit**

```bash
vendor/bin/pint
git add app/Services/ThermalPrintService.php resources/js/Pages/Dashboard/Transactions/Print.jsx resources/views/pdf/invoice.blade.php resources/views/pdf/receipt_58.blade.php resources/views/pdf/receipt_80.blade.php
git commit -m "feat(fnb): print modifiers and item notes"
```

### Task 15: Offline Cache, Docs, and Full Verification

**Files:**
- Modify: `resources/js/Utils/offlineDb.js:4`
- Create: `docs/features/modifiers.md`
- Modify: `docs/feature-index.md`
- Modify: `docs/architecture-overview.md`
- Modify: `docs/testing-manual.md`

**Interfaces:**
- Consumes: all previous tasks.
- Produces: an offline cache version that stores the enriched product payload; documentation for operators and future maintainers.

- [ ] **Step 1: Raise the offline database version**

In `resources/js/Utils/offlineDb.js`, change:

```js
const DB_VERSION = 2;
```

to:

```js
const DB_VERSION = 3;
```

No new object store is needed — `modifier_groups` travel inside the cached product records, and queued transactions already carry arbitrary JSON.

- [ ] **Step 2: Write the feature doc**

Create `docs/features/modifiers.md`:

```markdown
# Menu Modifiers

Modifier groups let a single product carry F&B choices such as size, sugar level, ice level, or toppings without creating a separate SKU per combination.

## Data model

- `modifier_groups` — name, `selection_type` (`single` or `multiple`), `min_select`, `max_select`, `is_active`, `sort_order`.
- `modifiers` — options inside a group: `name`, `price_delta` (integer rupiah, may be negative), `is_default`, `is_active`, `sort_order`.
- `product_modifier_groups` — attaches a group to a product and controls the per-product order.
- `product_modifier_overrides` — optional per-product price for one option. The effective delta is the override when present, otherwise the option's global `price_delta`.

## Snapshot tables

Cart lines, transaction details, and dine-in order items each store their own copy of the chosen options:

- `cart_modifiers`
- `transaction_detail_modifiers`
- `dine_order_item_modifiers`

Each row keeps `modifier_id` and `modifier_group_id` (both nullable on delete), plus `group_name`, `name`, and `price_delta`. Historical receipts therefore remain correct even after the library changes.

## Pricing

`PricingService` adds the sum of the line's modifier deltas to the item's base unit price before discounts. Percentage and quantity-break discounts apply to the product price only; bundle and buy-get rules use the modified unit price. The server always recomputes prices from option ids — clients never send prices.

## Cart identity

A cart line is identified by product, unit, note, and the set of chosen option ids. `line_signature` (sha1) makes two lines with different options or notes stay separate. The web and API cart endpoints merge only when the signature matches.

## Stock behavior

Products have a `track_stock` flag (default `true`). When it is `false`:

- the product stays visible in POS and the self-order menu even at zero stock;
- checkout skips the stock gate, stock decrement, mutation log, and batch allocation;
- it is excluded from low-stock notifications, reorder suggestions, and `isLowStock()`.

Composite products always consume their component stock, regardless of the flag. Cost of goods is still calculated for non-stocked items.

## Permissions

`modifiers-access`, `modifiers-create`, `modifiers-edit`, `modifiers-delete`. Super-admin and manager receive them; cashier does not. The library lives at **Dashboard → Modifier Menu** (`/dashboard/modifiers`).

## Known limits (Phase A)

- No product variants: every difference is a modifier.
- No combo or bundle product UI; the existing composite product feature is unchanged.
- Editing a cart line's modifiers is done by removing the line and adding it again.
- Quantity-break pricing is evaluated per line, not per combined product quantity.
```

- [ ] **Step 3: Update the indexes**

In `docs/feature-index.md`, add a row in the module table following the existing format:

```markdown
| Menu Modifiers | Attach reusable option groups (size, sugar, topping) to menu items with per-product price overrides and snapshot pricing. | [modifiers.md](features/modifiers.md) |
```

In `docs/architecture-overview.md`, add a bullet under the inventory/POS section:

```markdown
- **Menu modifiers** — reusable `modifier_groups`/`modifiers` attached per product through `product_modifier_groups`, with `product_modifier_overrides` for per-product pricing. Cart lines, transaction details, and dine-in items snapshot their selections so receipts stay stable. `products.track_stock` disables inventory gating for non-stocked F&B items.
```

- [ ] **Step 4: Extend the manual QA checklist**

In `docs/testing-manual.md`, add:

```markdown
## Menu Modifiers and Non-Stocked Items

- [ ] Create a `single` group with a required option and attach it to a product; the POS grid opens the picker instead of adding directly.
- [ ] Create a `multiple` group with `max_select = 2`; the third option is disabled.
- [ ] Set a per-product override; the modal total and the cart line use the override, not the global delta.
- [ ] Add the same product twice with different options; two separate cart lines appear and both survive a hold/resume.
- [ ] Add two lines with identical options and note; they merge into one line with quantity 2.
- [ ] Check out and verify the thermal receipt (58 mm and 80 mm), the web print page, and the PDF receipt list each option and the item note.
- [ ] Create a product with `track_stock = false` and zero stock; it remains orderable from POS and the dine-in QR menu, and stock is not decremented.
- [ ] Run a dine-in self-order with modifiers, accept it in the dashboard, and confirm the created transaction shows the options and note.
- [ ] Queue a sale offline with modifiers, reconnect, and confirm the synced transaction keeps the options and note.
```

- [ ] **Step 5: Full verification**

Run each command and require success:

```bash
php artisan test
vendor/bin/pint
PUPPETEER_SKIP_DOWNLOAD=true npm run build
```

- [ ] **Step 6: Commit**

```bash
git add resources/js/Utils/offlineDb.js docs/features/modifiers.md docs/feature-index.md docs/architecture-overview.md docs/testing-manual.md
git commit -m "docs(fnb): document modifiers and cover offline QA"
```

## Verification Summary

- Schema and models: Task 1
- Domain rules and line identity: Task 2
- Stock tracking flag: Task 3
- Web cart, API cart, pricing, checkout: Tasks 4–7
- Dine-in end to end: Task 8
- Product and modifier administration: Tasks 9–11
- POS and self-order interfaces: Tasks 12–13
- Printing: Task 14
- Offline, documentation, full suite: Task 15