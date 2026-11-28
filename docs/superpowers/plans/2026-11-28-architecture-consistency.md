# Architecture Consistency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyeragamkan arsitektur backend & frontend POS: controller tipis, Service + Action, FormRequest + Policy, Enum, Event/Job, API V1 tanpa inheritance, dan frontend berlapis — tanpa mengubah perilaku bisnis.

**Architecture:** HTTP layer hanya validate/authorize/render. Use-case tulis lewat Action, logika domain reusable lewat Service, baca kompleks lewat Query Object, DTO bertipe untuk input/output, Enum menggantikan magic string, dan side effect dipindah ke Event/Listener/Job. API V1 berbagi Service/Action dengan web, bukan mewarisi controller Apps.

**Tech Stack:** Laravel 13, PHP 8.3, Inertia 3, React 19, Vite 5, Tailwind 3, Spatie Permission, Sanctum, PHPUnit 12, Pint, ESLint, Prettier, Vitest.

**Spec:** Dokumen ini sekaligus menjadi spec desain (keputusan sudah disetujui: Service + Action, putus inheritance API, tetap JavaScript, semua modul).

## Global Constraints

- `product_warehouse.stock` adalah sumber stok operasional; `products.stock` agregat wajib disinkronkan dalam transaksi DB yang sama.
- Selalu `lockForUpdate()` baris inventori sebelum mutasi. Jangan mengubah pola transaksi/lock saat refactor.
- PHPUnit memakai SQLite `:memory:`; jangan asumsikan fitur MySQL.
- Test wajib `RefreshDatabase`; seed `PermissionSeeder → RoleSeeder → UserSeeder`; `markEmailAsVerified()` sebelum `actingAs()`.
- API test wajib ability eksplisit: `Sanctum::actingAs($user, ['*'])` atau token asli.
- Produk test wajib `tax_rate=0` jika pajak tidak diuji.
- Gunakan npm + `package-lock.json` yang sudah ada. Jangan menambah lockfile lain.
- Jangan jalankan demo seeder di production.
- Tidak ada perubahan kontrak API yang breaking; response shape dipertahankan.
- Setiap PR harus hijau: `vendor/bin/pint --test`, `php artisan test`, `npm run build`.
- Tidak ada komentar kode baru kecuali diminta; ikuti gaya file sekitar.

---

## Fase 0 — Guardrails

### Task 0.1: Tambah konfigurasi Pint

**Files:**
- Create: `pint.json`

- [ ] **Step 1: Tulis `pint.json`**

```json
{
    "preset": "laravel",
    "rules": {
        "ordered_imports": { "sort_algorithm": "alpha" },
        "no_unused_imports": true,
        "not_operator_with_successor_space": true
    }
}
```

- [ ] **Step 2: Verifikasi**

Run: `vendor/bin/pint --test`
Expected: PASS (atau daftar file yang perlu diformat; jalankan `vendor/bin/pint` lalu commit terpisah).

- [ ] **Step 3: Commit**

```bash
git add pint.json
git commit -m "chore: add pint configuration"
```

### Task 0.2: CI pipeline

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Tulis workflow**

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.3'
          extensions: mbstring, pdo_sqlite, sqlite3
      - run: composer install --no-interaction --prefer-dist
      - run: cp .env.example .env && php artisan key:generate
      - run: vendor/bin/pint --test
      - run: php artisan test
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: npm
      - run: PUPPETEER_SKIP_DOWNLOAD=true npm ci
      - run: npm run build
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add lint and test pipeline"
```

### Task 0.3: Frontend lint & test tooling

**Files:**
- Modify: `package.json`
- Create: `.eslintrc.cjs`
- Create: `.prettierrc`
- Create: `vitest.config.js`

- [ ] **Step 1: Tambah devDependencies dan scripts**

Tambahkan ke `package.json` (tanpa menghapus dependency yang ada):

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "lint": "eslint resources/js --ext .js,.jsx",
  "format": "prettier --write resources/js",
  "test": "vitest run"
},
"devDependencies": {
  "eslint": "^9.0.0",
  "eslint-plugin-react": "^7.34.0",
  "eslint-plugin-react-hooks": "^4.6.0",
  "prettier": "^3.3.0",
  "vitest": "^2.0.0"
}
```

- [ ] **Step 2: Tulis konfigurasi ESLint minimal**

```js
module.exports = {
  env: { browser: true, es2022: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  settings: { react: { version: 'detect' } },
  rules: { 'react/prop-types': 'off', 'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }] },
};
```

- [ ] **Step 3: Tulis `vitest.config.js`**

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['resources/js/**/*.test.js'] },
});
```

- [ ] **Step 4: Verifikasi**

Run: `npm ci && npm run lint && npm run test`
Expected: perintah berjalan (warning boleh; error harus diperbaiki atau file di-ignore eksplisit).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json .eslintrc.cjs .prettierrc vitest.config.js
git commit -m "chore(frontend): add eslint, prettier, vitest"
```

### Task 0.4: Baseline hijau

- [ ] **Step 1: Jalankan seluruh test & build**

Run: `php artisan test && npm run build`
Expected: PASS. Catat jumlah test sebagai baseline di PR deskripsi.

- [ ] **Step 2: Commit (jika ada perbaikan baseline)**

```bash
git add -A
git commit -m "test: establish green baseline before refactor"
```

---

## Fase 1 — Core Domain

### Task 1.1: Konvensi Action & DTO

**Files:**
- Create: `app/Data/README.md` (dokumentasi konvensi, bukan kode komentar)
- Create: `app/Actions/.gitkeep`

**Interfaces:**
- Produces: konvensi nama `app/Actions/{Domain}/{Verb}{Noun}Action::execute({Verb}{Noun}Data $data): {Noun}Result`.
- DTO: `final readonly class` dengan constructor bertipe; Result boleh model/array bertipe.

- [ ] **Step 1: Tulis konvensi**

```markdown
# Action & DTO Convention

- Action = satu use case tulis. Nama: `CreateSalesReturnAction`, `ApproveStockOpnameAction`.
- Signature: `public function execute(XxxData $data): XxxResult`.
- Action tidak boleh menyentuh `Request`, `Response`, atau `Inertia`.
- Transaksi DB dan lock berada di dalam Action/Service, bukan controller.
- DTO: `final readonly class` di `app/Data/{Domain}`.
- Service menyimpan logika domain yang dipakai >1 Action.
```

- [ ] **Step 2: Commit**

```bash
git add app/Data/README.md app/Actions/.gitkeep
git commit -m "docs: define action and dto conventions"
```

### Task 1.2: SalesReturnService + Actions

**Files:**
- Create: `app/Services/SalesReturnService.php`
- Create: `app/Actions/SalesReturn/CreateSalesReturnAction.php`
- Create: `app/Actions/SalesReturn/ApproveSalesReturnAction.php`
- Create: `app/Data/SalesReturn/CreateSalesReturnData.php`
- Modify: `app/Http/Controllers/Apps/SalesReturnController.php`
- Modify: `app/Http/Controllers/Api/V1/SalesReturnController.php`
- Test: `tests/Unit/Services/SalesReturnServiceTest.php`
- Test: `tests/Feature/SalesReturn/SalesReturnFlowTest.php`

**Interfaces:**
- Consumes: existing stock mutation helpers (`StockMutationService`), receivable logic.
- Produces: `SalesReturnService::create(CreateSalesReturnData): SalesReturn`, `::approve(SalesReturn, User): SalesReturn`.

- [ ] **Step 1: Tulis failing feature test**

```php
public function test_sales_return_approval_updates_warehouse_and_aggregate_stock(): void
{
    [$warehouse, $product, $transaction] = $this->makeReturnableTransaction(5);
    $return = $this->actingAs($this->admin)->post(route('sales-returns.store'), [
        'transaction_id' => $transaction->id,
        'warehouse_id' => $warehouse->id,
        'items' => [['product_id' => $product->id, 'quantity' => 2, 'reason' => 'rusak']],
    ])->assertRedirect();

    $this->actingAs($this->admin)
        ->post(route('sales-returns.approve', $return))
        ->assertRedirect();

    $this->assertSame(3, $product->fresh()->stock);
    $this->assertSame(3, $product->warehouses()->first()->pivot->stock);
}
```

- [ ] **Step 2: Jalankan, pastikan gagal**

Run: `php artisan test --filter=SalesReturnFlowTest`
Expected: FAIL (logic masih di controller / route belum sesuai).

- [ ] **Step 3: Implementasi Service + Action**

Pindahkan isi `DB::transaction`, update stok, dan pembuatan receivable dari `SalesReturnController` (baris ~100-300) ke `SalesReturnService`, dengan lock:

```php
DB::transaction(function () use ($data) {
    $product = Product::query()->lockForUpdate()->findOrFail($data->productId);
    $pivot = $product->warehouses()->whereKey($data->warehouseId)->lockForUpdate()->firstOrFail();
    $pivot->pivot->increment('stock', $data->quantity);
    $product->increment('stock', $data->quantity);
    StockMutation::create([...]);
});
```

Controller hanya:

```php
public function store(StoreSalesReturnRequest $request, CreateSalesReturnAction $action)
{
    $action->execute(CreateSalesReturnData::fromRequest($request));
    return back()->with('success', 'Retur dibuat.');
}
```

- [ ] **Step 4: Jalankan test**

Run: `php artisan test --filter=SalesReturn`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/Services/SalesReturnService.php app/Actions/SalesReturn app/Data/SalesReturn app/Http/Controllers/Apps/SalesReturnController.php tests
git commit -m "refactor(sales-return): extract service and actions from controller"
```

### Task 1.3: StockOpnameService

**Files:**
- Create: `app/Services/StockOpnameService.php`
- Create: `app/Actions/StockOpname/StoreStockOpnameAction.php`
- Create: `app/Actions/StockOpname/ApproveStockOpnameAction.php`
- Create: `app/Data/StockOpname/StockOpnameData.php`
- Modify: `app/Http/Controllers/Apps/StockOpnameController.php`
- Test: `tests/Feature/Inventory/StockOpnameTest.php`

- [ ] **Step 1: Tulis failing test untuk penyesuaian stok**

```php
public function test_approved_opname_adjusts_pivot_and_aggregate(): void
{
    $product = $this->makeProduct(stock: 10);
    $this->actingAs($this->admin)->post(route('stock-opnames.store'), [
        'warehouse_id' => $this->warehouse->id,
        'items' => [['product_id' => $product->id, 'physical_stock' => 7]],
    ])->assertRedirect();

    $opname = StockOpname::latest()->first();
    $this->actingAs($this->admin)->post(route('stock-opnames.approve', $opname))->assertRedirect();

    $this->assertSame(7, $product->fresh()->stock);
    $this->assertSame(7, $product->warehouses()->first()->pivot->stock);
}
```

- [ ] **Step 2: Implementasi** — pindahkan query & mutasi dari controller ke service; gunakan `lockForUpdate()`; catat `StockMutation` tipe opname.

- [ ] **Step 3: Verifikasi & commit**

Run: `php artisan test --filter=StockOpname`
```bash
git add app/Services/StockOpnameService.php app/Actions/StockOpname app/Data/StockOpname app/Http/Controllers/Apps/StockOpnameController.php tests
git commit -m "refactor(stock-opname): extract service from controller"
```

### Task 1.4: PricingRuleQuery + Action

**Files:**
- Create: `app/Queries/Pricing/PricingRuleQuery.php`
- Create: `app/Actions/Pricing/SavePricingRuleAction.php`
- Modify: `app/Http/Controllers/Apps/PricingRuleController.php`
- Test: `tests/Feature/Pricing/PricingRuleTest.php`

- [ ] **Step 1: Tulis test filter tetap sama**

```php
public function test_index_filters_by_active_and_outlet(): void
{
    $this->actingAs($this->admin)
        ->get(route('pricing-rules.index', ['active' => 1, 'outlet_id' => $this->outlet->id]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('PricingRules/Index'));
}
```

- [ ] **Step 2: Implementasi** — `PricingRuleQuery::forIndex(array $filters): LengthAwarePaginator`; controller cukup `return inertia(...)`.

- [ ] **Step 3: Verifikasi & commit**

Run: `php artisan test --filter=PricingRule`
```bash
git add app/Queries/Pricing app/Actions/Pricing app/Http/Controllers/Apps/PricingRuleController.php tests
git commit -m "refactor(pricing): add query object and save action"
```

### Task 1.5: Report Queries

**Files:**
- Create: `app/Queries/Reports/SalesInsightsQuery.php`
- Create: `app/Queries/Reports/StockReportQuery.php`
- Modify: `app/Http/Controllers/Reports/AdvancedSalesInsightsController.php`
- Test: `tests/Feature/Reports/AdvancedSalesInsightsTest.php`

- [ ] **Step 1: Tulis test** — endpoint mengembalikan props yang sama seperti sebelumnya (snapshot key).
- [ ] **Step 2: Implementasi** — pindahkan seluruh agregasi SQL dari controller ke Query Object; controller hanya memanggil query + `inertia`.
- [ ] **Step 3: Verifikasi & commit** — `php artisan test --filter=Reports`.

### Task 1.6: Pecah PosApiController

**Files:**
- Create: `app/Http/Controllers/Api/V1/Pos/ShiftController.php`
- Create: `app/Http/Controllers/Api/V1/Pos/CartController.php`
- Create: `app/Http/Controllers/Api/V1/Pos/CheckoutController.php`
- Create: `app/Http/Controllers/Api/V1/Pos/SyncController.php`
- Create: `app/Http/Controllers/Api/V1/Pos/TransactionController.php`
- Modify: `routes/api.php`
- Delete: `app/Http/Controllers/Api/PosApiController.php` setelah semua route dipindah
- Test: `tests/Feature/Api/Pos/PosCheckoutTest.php` (dan shift/cart/sync)

- [ ] **Step 1: Petakan route** — setiap route `pos/*` dipetakan ke controller baru; jangan ubah URL/kontrak.
- [ ] **Step 2: Tulis test kontrak** — `assertJsonStructure(['data' => [...]])` untuk checkout & sync.
- [ ] **Step 3: Implementasi** — controller baru extends base `Controller`, delegasi ke `CheckoutService`, `CashierShiftService`, dll.
- [ ] **Step 4: Verifikasi** — `php artisan test --filter=Api/Pos`.
- [ ] **Step 5: Commit**

```bash
git add app/Http/Controllers/Api/V1/Pos routes/api.php tests/Feature/Api/Pos
git rm app/Http/Controllers/Api/PosApiController.php
git commit -m "refactor(api): split PosApiController into focused controllers"
```

### Task 1.7: Pecah TransactionController (web)

**Files:**
- Create: `app/Queries/Transactions/TransactionIndexQuery.php`
- Modify: `app/Http/Controllers/Apps/TransactionController.php`
- Test: `tests/Feature/Transactions/TransactionIndexTest.php`

- [ ] **Step 1: Tulis test filter/pagination props.**
- [ ] **Step 2: Implementasi** — index memakai query object; `store` tetap delegasi `CheckoutService`; hapus query inline.
- [ ] **Step 3: Verifikasi & commit** — `php artisan test --filter=Transaction`.

### Task 1.8: HandleInertiaRequests SharedProps

**Files:**
- Create: `app/Support/Inertia/SharedProps.php`
- Modify: `app/Http/Middleware/HandleInertiaRequests.php`
- Test: `tests/Feature/Http/Middleware/SharedPropsTest.php`

- [ ] **Step 1: Tulis test** — shared props tidak menjalankan query berat untuk user tanpa permission; count benar.
- [ ] **Step 2: Implementasi** — pindahkan query ke `SharedProps`; gunakan `Cache::remember(60)` untuk count; `lazy()` untuk data berat; hanya query bila permission dimiliki.
- [ ] **Step 3: Verifikasi & commit** — `php artisan test --filter=SharedProps`.

---

## Fase 2 — FormRequest & Validation

### Task 2.1: Inventaris validasi inline

**Files:**
- Create: `docs/superpowers/plans/validation-inventory.md`

- [ ] **Step 1: Kumpulkan daftar**

Run: `rg -n "\$request->validate\(" app/Http/Controllers > docs/superpowers/plans/validation-inventory.md`
Expected: daftar 177 baris; kelompokkan per controller.

- [ ] **Step 2: Commit**

```bash
git add docs/superpowers/plans/validation-inventory.md
git commit -m "docs: inventory inline controller validations"
```

### Task 2.2: FormRequest per modul

**Files (contoh pola; ulangi untuk tiap modul di inventory):**
- Create: `app/Http/Requests/SalesReturn/StoreSalesReturnRequest.php`
- Create: `app/Http/Requests/SalesReturn/ApproveSalesReturnRequest.php`
- Create: `app/Http/Requests/StockOpname/StoreStockOpnameRequest.php`
- Create: `app/Http/Requests/PricingRule/StorePricingRuleRequest.php`
- Create: `app/Http/Requests/Transaction/CheckoutRequest.php`
- Create: `app/Http/Requests/Product/StoreProductRequest.php`
- Create: `app/Http/Requests/Product/UpdateProductRequest.php`
- Modify: seluruh controller target

**Interfaces:**
- Produces: `authorize(): bool` memanggil Policy; `rules(): array` identik dengan validasi lama.

- [ ] **Step 1: Tulis test validasi**

```php
public function test_checkout_requires_items(): void
{
    $this->actingAs($this->cashier)
        ->postJson('/api/v1/pos/checkout', [])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['items']);
}
```

- [ ] **Step 2: Implementasi FormRequest**

```php
final class StoreSalesReturnRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', SalesReturn::class);
    }

    public function rules(): array
    {
        return [
            'transaction_id' => ['required', 'exists:transactions,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
```

- [ ] **Step 3: Ganti `$request->validate()`** dengan type-hint FormRequest di controller.
- [ ] **Step 4: Verifikasi** — `rg "\$request->validate\(" app/Http/Controllers` harus 0 (kecuali terdokumentasi).
- [ ] **Step 5: Commit per modul** — `git commit -m "refactor(validation): move X validation to form requests"`.

---

## Fase 3 — Auth & Authorization

### Task 3.1: Policies

**Files:**
- Create: `app/Policies/TransactionPolicy.php`
- Create: `app/Policies/SalesReturnPolicy.php`
- Create: `app/Policies/ProductPolicy.php`
- Create: `app/Policies/OutletPolicy.php`
- Create: `app/Policies/UserPolicy.php`
- Create: `app/Policies/StockOpnamePolicy.php`
- Test: `tests/Feature/Authorization/PolicyMatrixTest.php`

- [ ] **Step 1: Tulis test matriks**

```php
public function test_cashier_cannot_view_other_outlet_transaction(): void
{
    $transaction = Transaction::factory()->for($this->outletB)->create();
    $this->assertFalse($this->cashier->can('view', $transaction));
    $this->assertTrue($this->admin->can('view', $transaction));
}
```

- [ ] **Step 2: Implementasi Policy** — delegasikan ke permission Spatie + cek `outlet_id` via `OutletAccessService`.
- [ ] **Step 3: Daftarkan** — auto-discovery Laravel cukup bila nama sesuai; verifikasi dengan test.
- [ ] **Step 4: Ganti pengecekan manual** — `ensureTransactionAccess()` → `$this->authorize('view', $transaction)`.
- [ ] **Step 5: Verifikasi & commit** — `php artisan test --filter=Authorization`.

### Task 3.2: Audit ability API

**Files:**
- Test: `tests/Feature/Api/AbilityMatrixTest.php`

- [ ] **Step 1: Tulis test** untuk setiap route master-data: index/show/store/update/destroy dengan ability benar dan salah.
- [ ] **Step 2: Jalankan**, perbaiki route yang salah ability.
- [ ] **Step 3: Commit** — `git commit -m "test(api): cover sanctum ability matrix"`.

---

## Fase 4 — Data Layer

### Task 4.1: Enum status

**Files:**
- Create: `app/Enums/PaymentStatus.php`
- Create: `app/Enums/PaymentMethod.php`
- Create: `app/Enums/OrderType.php`
- Create: `app/Enums/CashierShiftStatus.php`
- Create: `app/Enums/DineSessionStatus.php`
- Modify: model terkait (`Transaction`, `CashierShift`, `DineSession`, dll)

- [ ] **Step 1: Tulis test cast**

```php
public function test_transaction_status_is_enum(): void
{
    $trx = Transaction::factory()->create(['payment_status' => 'paid']);
    $this->assertSame(PaymentStatus::Paid, $trx->fresh()->payment_status);
}
```

- [ ] **Step 2: Implementasi Enum + `casts()`** — backing value sama dengan string lama agar data lama tetap valid.
- [ ] **Step 3: Ganti literal** — `rg "'(paid|pending|unpaid|pending_approval)'" app` lalu ganti bertahap; jangan ubah nilai DB.
- [ ] **Step 4: Verifikasi & commit** — `php artisan test`.

### Task 4.2: Local scopes umum

**Files:**
- Modify: `app/Models/Transaction.php`, `Product.php`, `CashierShift.php`, `DineSession.php`

- [ ] **Step 1: Tulis test scope**

```php
public function test_for_outlet_scope_filters_transactions(): void
{
    Transaction::factory()->for($this->outletA)->create();
    Transaction::factory()->for($this->outletB)->create();
    $this->assertCount(1, Transaction::forOutlet($this->outletA->id)->get());
}
```

- [ ] **Step 2: Implementasi** — `scopeForOutlet`, `scopeActive`, `scopeBetweenDates`, `scopeVisibleTo`.
- [ ] **Step 3: Pakai ulang** di Query Object/controller; verifikasi test.
- [ ] **Step 4: Commit** — `git commit -m "refactor(models): add reusable query scopes"`.

---

## Fase 5 — Events, Observers, Jobs

### Task 5.1: Event + Listener audit

**Files:**
- Create: `app/Events/TransactionCompleted.php`
- Create: `app/Listeners/RecordTransactionAudit.php`
- Modify: `app/Providers/EventServiceProvider.php` (atau auto-discovery)
- Test: `tests/Feature/AuditLogs/TransactionAuditTest.php`

- [ ] **Step 1: Tulis test** — setelah checkout, audit log tercatat.
- [ ] **Step 2: Implementasi** — dispatch event di Action; listener `ShouldQueue` memanggil `AuditLogService`.
- [ ] **Step 3: Verifikasi & commit.**

### Task 5.2: Job WhatsApp & CRM

**Files:**
- Create: `app/Jobs/SendWhatsAppMessage.php`
- Create: `app/Jobs/SyncCrmSegment.php`
- Modify: `app/Services/WhatsAppService.php`, `app/Services/CrmAutomationService.php`
- Test: `tests/Feature/Crm/QueuedCampaignTest.php`

- [ ] **Step 1: Tulis test dengan `Queue::fake()`** — job ter-dispatch, bukan dikirim sinkron.
- [ ] **Step 2: Implementasi** — bungkus pengiriman dalam Job; pastikan `QUEUE_CONNECTION=database` di production.
- [ ] **Step 3: Verifikasi** — `php artisan test --filter=Crm`.
- [ ] **Step 4: Commit.**

---

## Fase 6 — API V1 Decoupling

### Task 6.1: Putus inheritance

**Files (semua di `app/Http/Controllers/Api/V1/`):**
`TransactionController`, `OutletController`, `AuditLogController`, `PayableController`, `SettingController`, `StockOpnameController`, `CashierShiftController`, `UnitController`, `StockTransferController`, `StockMutationController`, `DineAreaController`, `PriceListController`, `PaymentSettingController`, `ReceivableController`, `BankAccountController`, `CrmCampaignController`, `MemberController`, `CustomerVoucherController`, `DineOrderController`, `SupplierReturnController`.

- [ ] **Step 1: Tulis test kontrak API** untuk tiap controller (shape + status) sebelum refactor.
- [ ] **Step 2: Ubah `extends Apps\XController` → `extends Controller`**, pindahkan dependensi ke constructor injection Service/Query.
- [ ] **Step 3: Jangan salin method Inertia** — hanya endpoint API yang didokumentasikan.
- [ ] **Step 4: Verifikasi** — `rg "extends \\?App\\\\Http\\\\Controllers\\\\Apps" app/Http/Controllers/Api` harus 0.
- [ ] **Step 5: Commit per controller group** — `git commit -m "refactor(api): decouple X from apps controller"`.

---

## Fase 7 — Frontend

### Task 7.1: API service layer

**Files:**
- Create: `resources/js/Services/http.js`
- Create: `resources/js/Services/transactions.js`
- Create: `resources/js/Services/products.js`
- Modify: halaman yang memakai `axios` langsung

- [ ] **Step 1: Tulis util + test Vitest**

```js
// resources/js/Services/http.test.js
import { describe, it, expect } from 'vitest';
import { buildUrl } from './http';

describe('buildUrl', () => {
  it('joins base and path', () => {
    expect(buildUrl('/api/v1', '/pos/checkout')).toBe('/api/v1/pos/checkout');
  });
});
```

- [ ] **Step 2: Implementasi `http.js`** — wrapper `fetch`/axios dengan CSRF + error normalisasi.
- [ ] **Step 3: Migrasi halaman** satu per satu; `rg "axios\\." resources/js/Pages` harus turun ke 0 di modul yang dimigrasi.
- [ ] **Step 4: Commit.**

### Task 7.2: Pecah halaman besar

**Files:**
- Modify: `resources/js/Pages/Transactions/Index.jsx` (2293)
- Create: `resources/js/Pages/Transactions/hooks/usePosCart.js`
- Create: `resources/js/Pages/Transactions/hooks/usePosCheckout.js`
- Create: `resources/js/Pages/Transactions/hooks/useOfflineSync.js`
- Create: `resources/js/Pages/Transactions/components/CartTable.jsx`
- Create: `resources/js/Pages/Transactions/components/ProductGrid.jsx`
- (lanjutkan pola sama untuk `Reports/Insights.jsx`, `Transactions/Print.jsx`, `Products/Edit.jsx`)

- [ ] **Step 1: Tulis test hook murni** (kalkulasi cart, diskon) dengan Vitest.
- [ ] **Step 2: Ekstrak hook & komponen** tanpa mengubah UI/perilaku.
- [ ] **Step 3: Verifikasi** — `npm run lint && npm run test && npm run build`; cek manual halaman POS.
- [ ] **Step 4: Commit** — `git commit -m "refactor(frontend): split POS page into hooks and components"`.

### Task 7.3: Standarkan form & permission hook

**Files:**
- Create: `resources/js/Hooks/useAuthorization.js`
- Modify: halaman form yang memakai `useForm` manual

- [ ] **Step 1: Implementasi hook** — `can(permission)` membaca shared `auth.permissions`.
- [ ] **Step 2: Ganti cek manual** di komponen.
- [ ] **Step 3: Verifikasi & commit.**

---

## Fase 8 — Testing Strategy

### Task 8.1: Test per layer

- [ ] **Step 1:** Setiap Service/Action baru wajib punya unit test di `tests/Unit/{Services,Actions}`.
- [ ] **Step 2:** Setiap endpoint baru/wajib punya feature test sukses + 403 + 422.
- [ ] **Step 3:** Tambah `tests/Feature/Api/ContractShapeTest.php` untuk shape response.
- [ ] **Step 4:** Target coverage inti ≥70% (Service/Action/Policy).
- [ ] **Step 5:** Commit per modul.

### Task 8.2: Concurrency regression

- [ ] **Step 1:** Pastikan `tests/Feature/Transactions/PosTransactionConcurrencyTest.php` tetap lulus setelah refactor stok.
- [ ] **Step 2:** Tambah test serupa untuk sales return & stock opname.
- [ ] **Step 3:** Commit.

---

## Fase 9 — Performance, Docs, Cleanup

### Task 9.1: N+1 & lazy loading guard

- [ ] **Step 1:** Aktifkan `Model::preventLazyLoading(! app()->isProduction())` di `AppServiceProvider::boot()`.
- [ ] **Step 2:** Jalankan test; perbaiki eager loading yang muncul.
- [ ] **Step 3:** Commit.

### Task 9.2: Dokumentasi & ADR

**Files:**
- Create: `docs/adr/0001-service-action-layering.md`
- Create: `docs/adr/0002-api-v1-decoupling.md`
- Modify: `docs/architecture-overview.md`
- Modify: `docs/feature-index.md`

- [ ] **Step 1: Tulis ADR** — keputusan, konsekuensi, contoh.
- [ ] **Step 2: Update overview** — diagram layer baru + aturan controller.
- [ ] **Step 3: Commit** — `git commit -m "docs: document architecture conventions and ADRs"`.

### Task 9.3: Hapus kode mati

- [ ] **Step 1:** `rg` controller/method yang tidak dirujuk route.
- [ ] **Step 2:** Hapus setelah dikonfirmasi tidak dipakai; jalankan test.
- [ ] **Step 3:** Commit.

---

## Urutan Eksekusi

```
0.1–0.4  →  1.1  →  1.2–1.8  →  2.1–2.2  →  3.1–3.2
                     │
                     ├→ 4.1–4.2
                     ├→ 5.1–5.2
                     ├→ 6.1 (per controller)
                     └→ 7.1–7.3
8.1–8.2 berjalan di setiap fase
9.1–9.3 di akhir
```

## Definition of Done (global)

- `vendor/bin/pint --test` PASS.
- `php artisan test` PASS, jumlah test tidak berkurang.
- `npm run lint`, `npm run test`, `npm run build` PASS.
- Tidak ada `DB::` di controller yang menjadi target.
- Tidak ada `$request->validate()` di controller target.
- Tidak ada `extends Apps\...` di `Api/V1`.
- Tidak ada magic string status baru; gunakan Enum.
- Setiap Action/Service punya test.
- Kontrak API tidak berubah (kecuali disetujui).

## Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Refactor stok merusak konsistensi pivot/agregat | Test concurrency + lock tetap; review diff transaksi |
| API mobile rusak | Contract test sebelum/sesudah; pertahankan URL & shape |
| Perubahan perilaku tersembunyi | Test karakterisasi per endpoint sebelum refactor |
| Scope melebar | Ikuti inventaris modul; satu PR satu modul |
| Frontend regresi | Split tanpa ubah props; lint/test/build gate |