<?php

namespace Tests\Feature\Documents;

use App\Models\Category;
use App\Models\ModifierGroup;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class DocumentOutletAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_invoice_document_rejects_transaction_from_another_outlet(): void
    {
        $outletA = Outlet::create(['code' => 'DOA', 'name' => 'Document A']);
        $outletB = Outlet::create(['code' => 'DOB', 'name' => 'Document B']);
        $warehouseB = Warehouse::create([
            'code' => 'WH-DOB',
            'name' => 'Warehouse B',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
            'outlet_id' => $outletB->id,
        ]);
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->outlets()->attach($outletA->id, ['is_default' => true]);
        $user->givePermissionTo(Permission::firstOrCreate([
            'name' => 'transactions-access',
            'guard_name' => 'web',
        ]));

        $transaction = Transaction::create([
            'cashier_id' => $user->id,
            'warehouse_id' => $warehouseB->id,
            'invoice' => 'INV-DOC-CROSS-OUTLET',
            'cash' => 0,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 10000,
            'total' => 10000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);

        $this->actingAs($user)
            ->get(route('pdf.transactions.invoice', $transaction->invoice))
            ->assertNotFound();
    }

    public function test_receipt_document_renders_detail_modifiers_without_lazy_loading(): void
    {
        $outlet = Outlet::create(['code' => 'DOC', 'name' => 'Document Outlet']);
        $warehouse = Warehouse::create([
            'code' => 'WH-DOC',
            'name' => 'Warehouse Document',
            'type' => 'branch',
            'is_active' => true,
            'sort_order' => 0,
            'outlet_id' => $outlet->id,
        ]);
        $user = User::factory()->create();
        $user->markEmailAsVerified();
        $user->outlets()->attach($outlet->id, ['is_default' => true]);
        $user->givePermissionTo(Permission::firstOrCreate([
            'name' => 'transactions-access',
            'guard_name' => 'web',
        ]));

        $category = Category::create(['name' => 'Coffee', 'description' => '', 'image' => '']);
        $product = Product::create([
            'category_id' => $category->id,
            'image' => '',
            'barcode' => 'KOP-TEST-001',
            'sku' => 'KOP-TEST-001',
            'title' => 'Kopi Susu Test',
            'description' => '',
            'buy_price' => 10000,
            'sell_price' => 24000,
            'stock' => 10,
            'tax_rate' => 0,
        ]);

        $transaction = Transaction::create([
            'cashier_id' => $user->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => 'INV-DOC-MODIFIER',
            'cash' => 24000,
            'change' => 0,
            'discount' => 0,
            'grand_total' => 24000,
            'total' => 24000,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
        ]);

        $detail = $transaction->details()->create([
            'product_id' => $product->id,
            'qty' => 1,
            'price' => 24000,
        ]);

        $group = ModifierGroup::create([
            'name' => 'Ukuran',
            'selection_type' => ModifierGroup::SELECTION_SINGLE,
            'min_select' => 0,
            'max_select' => 1,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $modifier = $group->modifiers()->create([
            'name' => 'Large',
            'price_delta' => 5000,
            'is_default' => false,
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $detail->modifiers()->create([
            'modifier_id' => $modifier->id,
            'modifier_group_id' => $group->id,
            'group_name' => $group->name,
            'name' => $modifier->name,
            'price_delta' => $modifier->price_delta,
        ]);

        $this->actingAs($user)
            ->get(route('pdf.transactions.receipt', [$transaction->invoice, '58']))
            ->assertOk();
    }
}
