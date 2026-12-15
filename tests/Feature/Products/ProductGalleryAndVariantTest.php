<?php

namespace Tests\Feature\Products;

use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ProductVariantWarehouse;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class ProductGalleryAndVariantTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();

        foreach ([
            'products-access',
            'products-create',
            'products-edit',
            'transactions-access',
            'cashier-shifts-access',
            'cashier-shifts-open',
        ] as $permission) {
            Permission::firstOrCreate([
                'name' => $permission,
                'guard_name' => 'web',
            ]);
        }
    }

    public function test_product_can_be_created_with_multiple_images_and_primary_selected(): void
    {
        Storage::fake('local');
        $user = $this->createUserWithPermissions(['products-create', 'products-edit']);
        $category = $this->createCategory();

        $file1 = UploadedFile::fake()->image('front.jpg');
        $file2 = UploadedFile::fake()->image('side.jpg');

        $response = $this->actingAs($user)->post(route('products.store'), [
            'barcode' => 'BC-GAL-001',
            'sku' => 'SKU-GAL-001',
            'title' => 'Kaos Polos',
            'description' => 'Kaos katun',
            'category_id' => $category->id,
            'buy_price' => 30000,
            'sell_price' => 50000,
            'stock' => 10,
            'gallery_images' => [$file1, $file2],
            'primary_image_index' => 1,
        ]);

        $response->assertRedirect(route('products.index'));

        $product = Product::where('sku', 'SKU-GAL-001')->firstOrFail();
        $images = $product->images()->get();

        $this->assertCount(2, $images);
        $this->assertFalse($images[0]->is_primary);
        $this->assertTrue($images[1]->is_primary);
        $this->assertSame(
            asset('/storage/products/'.$images[1]->image),
            $product->image
        );
    }

    public function test_gallery_reorder_and_replace_preserves_historical_transaction_snapshots(): void
    {
        Storage::fake('local');
        $user = $this->createUserWithPermissions(['products-create', 'products-edit']);
        $category = $this->createCategory();

        $product = Product::create([
            'image' => null,
            'barcode' => 'BC-SNAP-001',
            'sku' => 'SKU-SNAP-001',
            'title' => 'Topi',
            'description' => 'Topi kasual',
            'category_id' => $category->id,
            'buy_price' => 15000,
            'sell_price' => 35000,
            'stock' => 5,
            'tax_rate' => 0,
        ]);

        $transaction = Transaction::create([
            'cashier_id' => $user->id,
            'invoice' => 'INV-SNAP-001',
            'cash' => 35000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 35000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);
        $detail = $transaction->details()->create([
            'product_id' => $product->id,
            'qty' => 1,
            'base_unit_price' => 35000,
            'unit_price' => 35000,
            'price' => 35000,
        ]);

        $this->actingAs($user)->post(route('products.gallery.store', $product), [
            'images' => [
                UploadedFile::fake()->image('one.jpg'),
                UploadedFile::fake()->image('two.jpg'),
            ],
        ])->assertRedirect();

        $images = $product->images()->get();
        $this->assertCount(2, $images);

        $this->actingAs($user)->patch(route('products.gallery.reorder', $product), [
            'ordered_ids' => [$images[1]->id, $images[0]->id],
            'primary_image_id' => $images[1]->id,
        ])->assertRedirect();

        $this->actingAs($user)->delete(route('products.gallery.destroy', [$product, $images[1]]))
            ->assertRedirect();

        $detail->refresh();
        $this->assertSame(35000, $detail->price);
        $this->assertCount(1, $product->images()->get());
    }

    public function test_product_without_image_can_be_created_and_sold(): void
    {
        $user = $this->createUserWithPermissions(['products-create', 'transactions-access', 'cashier-shifts-access', 'cashier-shifts-open']);
        $category = $this->createCategory();
        $warehouse = Warehouse::create(['code' => 'MAIN', 'name' => 'Main', 'is_active' => true]);
        $shift = CashierShift::create([
            'user_id' => $user->id,
            'opened_by' => $user->id,
            'warehouse_id' => $warehouse->id,
            'opening_cash' => 100000,
            'status' => 'open',
            'opened_at' => now(),
        ]);
        $customer = Customer::create(['name' => 'Walk-in', 'no_telp' => 62811111, 'address' => 'Test']);

        $this->actingAs($user)->post(route('products.store'), [
            'barcode' => 'BC-NOIMG-001',
            'sku' => 'SKU-NOIMG-001',
            'title' => 'Jasa Bungkus',
            'description' => 'Tanpa gambar',
            'category_id' => $category->id,
            'buy_price' => 0,
            'sell_price' => 5000,
            'stock' => 10,
        ])->assertRedirect(route('products.index'));

        $product = Product::where('sku', 'SKU-NOIMG-001')->firstOrFail();
        $product->update(['tax_rate' => 0]);
        $this->assertNull($product->image);
        $product->warehouses()->sync([$warehouse->id => ['stock' => 10]]);

        $this->actingAs($user)->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'qty' => 2,
        ])->assertRedirect(route('transactions.index'));

        $this->actingAs($user)->post(route('transactions.store'), [
            'customer_id' => $customer->id,
            'discount' => 0,
            'grand_total' => 10000,
            'cash' => 10000,
            'change' => 0,
            'payment_method' => 'cash',
        ])->assertRedirect();

        $this->assertDatabaseHas('transactions', ['grand_total' => 10000, 'cashier_shift_id' => $shift->id]);
    }

    public function test_variants_can_be_created_duplicates_rejected_and_stock_deducted_independently(): void
    {
        $user = $this->createUserWithPermissions(['products-edit', 'transactions-access', 'cashier-shifts-access', 'cashier-shifts-open']);
        $category = $this->createCategory();
        $warehouse = Warehouse::create(['code' => 'MAIN', 'name' => 'Main', 'is_active' => true]);
        CashierShift::create([
            'user_id' => $user->id,
            'opened_by' => $user->id,
            'warehouse_id' => $warehouse->id,
            'opening_cash' => 100000,
            'status' => 'open',
            'opened_at' => now(),
        ]);
        $customer = Customer::create(['name' => 'Budi', 'no_telp' => 62822222, 'address' => 'Test']);

        $product = Product::create([
            'image' => null,
            'barcode' => 'BC-SHIRT-001',
            'sku' => 'SKU-SHIRT-001',
            'title' => 'Kemeja',
            'description' => 'Kemeja Linen',
            'category_id' => $category->id,
            'buy_price' => 50000,
            'sell_price' => 100000,
            'stock' => 0,
            'tax_rate' => 0,
        ]);

        $this->actingAs($user)->post(route('products.variants.store', $product), [
            'sku' => 'SKU-SHIRT-M',
            'options' => ['Size' => 'M'],
            'buy_price' => 50000,
            'sell_price' => 100000,
            'stock' => 5,
            'warehouse_id' => $warehouse->id,
        ])->assertRedirect();

        $this->actingAs($user)->post(route('products.variants.store', $product), [
            'sku' => 'SKU-SHIRT-L',
            'options' => ['Size' => 'L'],
            'buy_price' => 55000,
            'sell_price' => 110000,
            'stock' => 4,
            'warehouse_id' => $warehouse->id,
        ])->assertRedirect();

        // Duplicate option combination rejected with 422/validation error
        $this->actingAs($user)->post(route('products.variants.store', $product), [
            'sku' => 'SKU-SHIRT-M2',
            'options' => ['size' => 'm'],
            'buy_price' => 50000,
            'sell_price' => 100000,
            'stock' => 2,
            'warehouse_id' => $warehouse->id,
        ])->assertSessionHasErrors('options');

        $variantM = ProductVariant::where('sku', 'SKU-SHIRT-M')->firstOrFail();
        $variantL = ProductVariant::where('sku', 'SKU-SHIRT-L')->firstOrFail();

        $this->actingAs($user)->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'product_variant_id' => $variantM->id,
            'qty' => 2,
        ])->assertRedirect(route('transactions.index'));

        $this->actingAs($user)->post(route('transactions.store'), [
            'customer_id' => $customer->id,
            'discount' => 0,
            'grand_total' => 200000,
            'cash' => 200000,
            'change' => 0,
            'payment_method' => 'cash',
        ])->assertRedirect();

        $this->assertSame(3, $variantM->fresh()->stock);
        $this->assertSame(3, ProductVariantWarehouse::where('product_variant_id', $variantM->id)->where('warehouse_id', $warehouse->id)->value('stock'));
        $this->assertSame(4, $variantL->fresh()->stock);
        $this->assertDatabaseHas('transaction_details', [
            'product_id' => $product->id,
            'product_variant_id' => $variantM->id,
            'variant_label' => 'Size: M',
        ]);

        // Archive variant and ensure new sales are prevented
        $this->actingAs($user)->patch(route('products.variants.archive', [$product, $variantM]))
            ->assertRedirect();
        $this->assertFalse($variantM->fresh()->is_active);

        $this->actingAs($user)->post(route('transactions.addToCart'), [
            'product_id' => $product->id,
            'product_variant_id' => $variantM->id,
            'qty' => 1,
        ])->assertSessionHas('error');
    }

    public function test_unauthorized_user_cannot_mutate_gallery_or_variants(): void
    {
        $user = $this->createUserWithPermissions(['products-access']);
        $category = $this->createCategory();
        $product = Product::create([
            'image' => null,
            'barcode' => 'BC-AUTH-001',
            'sku' => 'SKU-AUTH-001',
            'title' => 'Item Auth',
            'description' => 'Desc',
            'category_id' => $category->id,
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 1,
            'tax_rate' => 0,
        ]);

        $this->actingAs($user)->post(route('products.variants.store', $product), [
            'sku' => 'SKU-AUTH-V1',
            'options' => ['Size' => 'S'],
            'buy_price' => 1000,
            'sell_price' => 2000,
            'stock' => 1,
        ])->assertForbidden();
    }

    private function createUserWithPermissions(array $permissions): User
    {
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->givePermissionTo($permissions);

        return $user;
    }

    private function createCategory(): Category
    {
        return Category::create([
            'name' => 'Apparel',
            'description' => 'Apparel category',
            'image' => 'apparel.png',
        ]);
    }
}
