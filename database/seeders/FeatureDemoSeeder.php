<?php

namespace Database\Seeders;

use App\Models\BankAccount;
use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerCampaign;
use App\Models\CustomerCampaignLog;
use App\Models\CustomerSegment;
use App\Models\CustomerSegmentMembership;
use App\Models\DineArea;
use App\Models\DineOrder;
use App\Models\DiningTable;
use App\Models\DiscountApprovalLog;
use App\Models\KitchenStation;
use App\Models\KitchenStationCategory;
use App\Models\LoyaltyPointHistory;
use App\Models\Modifier;
use App\Models\ModifierGroup;
use App\Models\Outlet;
use App\Models\PriceList;
use App\Models\PricingRule;
use App\Models\PricingRuleBuyGetItem;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\ProductModifierOverride;
use App\Models\ProductWarehouse;
use App\Models\Transaction;
use App\Models\TransactionTender;
use App\Models\Unit;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\DineOrderService;
use App\Services\StockTransferService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class FeatureDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! $this->requiredTablesExist()) {
            $this->command?->warn('Skipping FeatureDemoSeeder because required tables do not exist.');

            return;
        }

        $this->resetFeatureData();

        $admin = User::where('email', 'arya@gmail.com')->first() ?? User::first();
        $cashier = User::where('email', 'cashier@gmail.com')->first() ?? $admin;

        if (! $admin || ! $cashier) {
            $this->command?->warn('Skipping FeatureDemoSeeder because sample users are missing.');

            return;
        }

        $products = Product::orderBy('id')->get()->keyBy('barcode');
        $customers = Customer::orderBy('id')->get()->keyBy('name');

        if ($products->isEmpty() || $customers->isEmpty()) {
            $this->command?->warn('Skipping FeatureDemoSeeder because products or customers are missing.');

            return;
        }

        $this->command?->info('Seeding feature demo data...');

        Auth::setUser($admin);

        try {
            $warehouses = $this->seedWarehouses($products);
            $this->seedUnits($products);
            $this->seedProductBatches($products, $warehouses);
            $this->seedCompositeProduct($products);
            $modifiers = $this->seedModifiers($products);
            $this->seedKitchenStations();
            $this->seedPricingRules($products);
            $this->seedPriceLists($products);
            $this->seedCustomerSegments($customers);
            $this->seedCustomerCampaigns($customers);
            $this->seedStockTransfers($products, $warehouses, $admin);
            $this->seedDineIn($products, $customers, $cashier, $modifiers);
            $this->seedDiscountApprovalLogs($cashier, $admin);
            $this->seedLoyaltyPointHistory($customers);
            $this->seedSplitPayment();
            $this->syncGlobalStock();
        } finally {
            Auth::logout();
        }
    }

    private function seedSplitPayment(): void
    {
        if (! Schema::hasTable('transaction_tenders')) {
            return;
        }

        $transaction = Transaction::where('payment_method', 'cash')->oldest('id')->first();
        $bankAccount = BankAccount::active()->ordered()->first();

        if (! $transaction || ! $bankAccount || (int) $transaction->grand_total < 2) {
            return;
        }

        $cashAmount = intdiv((int) $transaction->grand_total, 2);
        $bankAmount = (int) $transaction->grand_total - $cashAmount;
        $transaction->tenders()->delete();
        $transaction->tenders()->createMany([
            [
                'method' => TransactionTender::METHOD_CASH,
                'amount' => $cashAmount,
                'cash_received' => $cashAmount,
                'change' => 0,
                'payment_status' => TransactionTender::STATUS_PAID,
                'paid_at' => now(),
            ],
            [
                'method' => TransactionTender::METHOD_BANK_TRANSFER,
                'amount' => $bankAmount,
                'bank_account_id' => $bankAccount->id,
                'payment_status' => TransactionTender::STATUS_PAID,
                'paid_at' => now(),
            ],
        ]);
        $transaction->update([
            'payment_method' => 'split',
            'payment_status' => 'paid',
            'cash' => $cashAmount,
            'change' => 0,
            'bank_account_id' => $bankAccount->id,
        ]);
    }

    private function syncGlobalStock(): void
    {
        Product::query()
            ->select('products.id')
            ->selectRaw('COALESCE(SUM(product_warehouse.stock), 0) AS pivot_total')
            ->leftJoin('product_warehouse', 'product_warehouse.product_id', '=', 'products.id')
            ->groupBy('products.id')
            ->get()
            ->each(fn ($product) => Product::whereKey($product->id)->update([
                'stock' => (int) $product->pivot_total,
            ]));
    }

    private function requiredTablesExist(): bool
    {
        return collect([
            'warehouses',
            'product_warehouse',
            'units',
            'product_units',
            'product_batches',
            'composite_product_items',
            'pricing_rules',
            'pricing_rule_qty_breaks',
            'pricing_rule_bundle_items',
            'pricing_rule_buy_get_items',
            'price_lists',
            'price_list_items',
            'customer_segments',
            'customer_segment_memberships',
            'customer_campaigns',
            'customer_campaign_logs',
            'stock_transfers',
            'stock_transfer_items',
            'dine_areas',
            'dine_tables',
            'dine_orders',
            'dine_order_items',
            'discount_approval_logs',
            'loyalty_point_histories',
        ])->every(fn (string $table) => Schema::hasTable($table));
    }

    private function resetFeatureData(): void
    {
        Schema::disableForeignKeyConstraints();

        $tables = [
            'kitchen_ticket_items',
            'kitchen_tickets',
            'product_kitchen_station_overrides',
            'kitchen_station_categories',
            'kitchen_stations',
            'dine_order_item_modifiers',
            'dine_order_item_batch_allocations',
            'dine_order_items',
            'dine_orders',
            'dine_bills',
            'dine_sessions',
            'dine_tables',
            'dine_areas',
            'product_modifier_overrides',
            'product_modifier_groups',
            'modifiers',
            'modifier_groups',
            'stock_transfer_items',
            'stock_transfers',
            'customer_campaign_logs',
            'customer_campaigns',
            'customer_segment_memberships',
            'customer_segments',
            'price_list_items',
            'price_lists',
            'pricing_rule_buy_get_items',
            'pricing_rule_bundle_items',
            'pricing_rule_qty_breaks',
            'pricing_rules',
            'composite_product_items',
            'product_batches',
            'product_units',
            'discount_approval_logs',
            'loyalty_point_histories',
        ];

        foreach ($tables as $table) {
            if (Schema::hasTable($table)) {
                DB::table($table)->truncate();
            }
        }

        Schema::enableForeignKeyConstraints();
    }

    private function seedWarehouses(Collection $products): array
    {
        $pusat = Warehouse::where('code', 'PUSAT')->first();

        if (! $pusat) {
            $pusat = Warehouse::create([
                'code' => 'PUSAT',
                'name' => 'Dapur & Gudang Pusat',
                'type' => 'main',
                'is_active' => true,
                'sort_order' => 0,
            ]);
        }

        // DatabaseSeeder creates PUSAT before demo products exist. Ensure the
        // warehouse pivot is present even when PUSAT already exists.
        foreach ($products as $product) {
            ProductWarehouse::firstOrCreate(
                [
                    'product_id' => $product->id,
                    'warehouse_id' => $pusat->id,
                ],
                ['stock' => max(0, (int) $product->stock)]
            );
        }

        $salesWarehouses = Warehouse::whereIn('code', ['WH-TJH', 'WH-CBN', 'WH-BGT'])
            ->get()
            ->keyBy('code');

        foreach ($salesWarehouses as $warehouse) {
            foreach ($products as $product) {
                ProductWarehouse::firstOrCreate(
                    ['product_id' => $product->id, 'warehouse_id' => $warehouse->id],
                    ['stock' => 25]
                );
            }
        }

        $this->command?->info('  - Warehouses ready (PUSAT + 3 cafe outlets).');

        return [
            'pusat' => $pusat,
            'tjh' => $salesWarehouses->get('WH-TJH'),
            'cbn' => $salesWarehouses->get('WH-CBN'),
            'bgt' => $salesWarehouses->get('WH-BGT'),
        ];
    }

    private function seedUnits(Collection $products): void
    {
        $pcs = Unit::where('code', 'PCS')->first() ?? Unit::create(['code' => 'PCS', 'name' => 'Pieces', 'symbol' => 'pcs']);
        $box = Unit::where('code', 'BOX')->first() ?? Unit::create(['code' => 'BOX', 'name' => 'Box', 'symbol' => 'box']);
        $karton = Unit::where('code', 'KARTON')->first() ?? Unit::create(['code' => 'KARTON', 'name' => 'Karton', 'symbol' => 'krt']);
        $liter = Unit::where('code', 'LITER')->first() ?? Unit::create(['code' => 'LITER', 'name' => 'Liter', 'symbol' => 'l']);

        $targets = [
            'BBK-0010' => ['base' => $pcs, 'alt' => $box, 'factor' => 50],
            'BBK-0011' => ['base' => $pcs, 'alt' => $box, 'factor' => 50],
            'BBK-0003' => ['base' => $liter, 'alt' => $karton, 'factor' => 12],
            'BBK-0004' => ['base' => $liter, 'alt' => $karton, 'factor' => 6],
        ];

        foreach ($targets as $barcode => $cfg) {
            $product = $products->get($barcode);

            if (! $product) {
                continue;
            }

            $product->units()->syncWithoutDetaching([
                $cfg['base']->id => [
                    'is_base' => true,
                    'conversion_factor' => 1,
                    'buy_price' => $product->buy_price,
                    'sell_price' => $product->sell_price,
                    'barcode' => $product->barcode,
                    'sku_suffix' => null,
                ],
                $cfg['alt']->id => [
                    'is_base' => false,
                    'conversion_factor' => $cfg['factor'],
                    'buy_price' => $product->buy_price * $cfg['factor'],
                    'sell_price' => $product->sell_price * $cfg['factor'],
                    'barcode' => $product->barcode.'-'.$cfg['alt']->code,
                    'sku_suffix' => $cfg['alt']->code,
                ],
            ]);
        }

        $this->command?->info('  - Units attached (cup per box, susu per karton).');
    }

    private function seedProductBatches(Collection $products, array $warehouses): void
    {
        $targets = [
            'BBK-0001' => ['BATCH-GAYO-001', now()->addMonths(6)->toDateString()],
            'BBK-0003' => ['BATCH-SUSU-001', now()->addDays(10)->toDateString()],
            'BBK-0004' => ['BATCH-OAT-001', now()->addDays(20)->toDateString()],
            'SNK-0001' => ['BATCH-CROISSANT-001', now()->addDays(2)->toDateString()],
        ];

        foreach ($targets as $barcode => [$batchNumber, $expiredAt]) {
            $product = $products->get($barcode);

            if (! $product) {
                continue;
            }

            ProductBatch::create([
                'product_id' => $product->id,
                'warehouse_id' => $warehouses['pusat']->id,
                'batch_number' => $batchNumber,
                'expired_at' => $expiredAt,
                'received_at' => now()->subDays(14)->toDateString(),
                'stock' => (int) floor($product->stock / 2),
            ]);
        }

        $this->command?->info('  - Product batches seeded (incl. susu & pastry expiring soon).');
    }

    private function seedCompositeProduct(Collection $products): void
    {
        $nasiGoreng = $products->get('MKN-0001');
        $beras = $products->get('BBK-0007');
        $telur = $products->get('BBK-0008');
        $minyak = $products->get('BBK-0009');

        if (! $nasiGoreng || ! $beras || ! $telur || ! $minyak) {
            return;
        }

        $nasiGoreng->update(['is_composite' => true]);

        $nasiGoreng->components()->sync([
            $beras->id => ['qty' => 1],
            $telur->id => ['qty' => 1],
            $minyak->id => ['qty' => 1],
        ]);

        $this->command?->info('  - Composite product (Nasi Goreng Kampung) created.');
    }

    /**
     * @return array{groups: array<string, ModifierGroup>, items: array<string, Modifier>}
     */
    private function seedModifiers(Collection $products): array
    {
        if (! Schema::hasTable('modifier_groups') || ! Schema::hasTable('modifiers')) {
            return ['groups' => [], 'items' => []];
        }

        $definitions = [
            [
                'name' => 'Ukuran',
                'selection_type' => ModifierGroup::SELECTION_SINGLE,
                'min_select' => 1,
                'max_select' => 1,
                'sort_order' => 1,
                'items' => [
                    ['Regular', 0, true],
                    ['Large', 6000, false],
                ],
            ],
            [
                'name' => 'Suhu',
                'selection_type' => ModifierGroup::SELECTION_SINGLE,
                'min_select' => 1,
                'max_select' => 1,
                'sort_order' => 2,
                'items' => [
                    ['Panas', 0, true],
                    ['Dingin', 2000, false],
                ],
            ],
            [
                'name' => 'Level Gula',
                'selection_type' => ModifierGroup::SELECTION_SINGLE,
                'min_select' => 0,
                'max_select' => 1,
                'sort_order' => 3,
                'items' => [
                    ['Normal', 0, true],
                    ['Less Sugar', 0, false],
                    ['No Sugar', 0, false],
                ],
            ],
            [
                'name' => 'Pilihan Susu',
                'selection_type' => ModifierGroup::SELECTION_SINGLE,
                'min_select' => 0,
                'max_select' => 1,
                'sort_order' => 4,
                'items' => [
                    ['Susu Segar', 0, true],
                    ['Oat Milk', 8000, false],
                    ['Susu Almond', 8000, false],
                ],
            ],
            [
                'name' => 'Extra Shot',
                'selection_type' => ModifierGroup::SELECTION_MULTIPLE,
                'min_select' => 0,
                'max_select' => 2,
                'sort_order' => 5,
                'items' => [
                    ['Extra Espresso', 7000, false],
                    ['Extra Vanilla Syrup', 5000, false],
                ],
            ],
            [
                'name' => 'Topping',
                'selection_type' => ModifierGroup::SELECTION_MULTIPLE,
                'min_select' => 0,
                'max_select' => 3,
                'sort_order' => 6,
                'items' => [
                    ['Whipped Cream', 5000, false],
                    ['Boba', 6000, false],
                    ['Cinnamon', 3000, false],
                ],
            ],
        ];

        $groups = [];
        $items = [];

        foreach ($definitions as $definition) {
            $group = ModifierGroup::create([
                'name' => $definition['name'],
                'selection_type' => $definition['selection_type'],
                'min_select' => $definition['min_select'],
                'max_select' => $definition['max_select'],
                'is_active' => true,
                'sort_order' => $definition['sort_order'],
            ]);

            $group->modifiers()->createMany(collect($definition['items'])
                ->map(fn (array $item, int $index) => [
                    'name' => $item[0],
                    'price_delta' => $item[1],
                    'is_default' => $item[2],
                    'is_active' => true,
                    'sort_order' => $index + 1,
                ])
                ->all());

            $group->load('modifiers');

            $groups[$group->name] = $group;

            foreach ($group->modifiers as $modifier) {
                $items[$modifier->name] = $modifier;
            }
        }

        $categorySlugs = [
            'Coffee' => ['Ukuran', 'Suhu', 'Level Gula', 'Pilihan Susu', 'Extra Shot'],
            'Non-Coffee' => ['Ukuran', 'Suhu', 'Level Gula', 'Pilihan Susu', 'Topping'],
            'Dessert' => ['Topping'],
        ];

        $categoryNames = Category::pluck('name', 'id');

        foreach ($products as $product) {
            $categoryName = $categoryNames[$product->category_id] ?? null;

            if (! $categoryName || ! isset($categorySlugs[$categoryName])) {
                continue;
            }

            $pivot = [];
            $sort = 1;

            foreach ($categorySlugs[$categoryName] as $groupName) {
                if (! isset($groups[$groupName])) {
                    continue;
                }

                $pivot[$groups[$groupName]->id] = ['sort_order' => $sort++, 'is_active' => true];
            }

            if ($pivot !== []) {
                $product->modifierGroups()->syncWithoutDetaching($pivot);
            }
        }

        // Oat milk is charged a little more on the signature gula aren latte.
        $signature = $products->get('KOP-0003');
        $oatMilk = $items['Oat Milk'] ?? null;

        if ($signature && $oatMilk && Schema::hasTable('product_modifier_overrides')) {
            ProductModifierOverride::updateOrCreate(
                ['product_id' => $signature->id, 'modifier_id' => $oatMilk->id],
                ['price_delta' => 9000, 'is_active' => true]
            );
        }

        $this->command?->info('  - Modifier groups seeded (ukuran, suhu, gula, susu, extra shot, topping).');

        return ['groups' => $groups, 'items' => $items];
    }

    private function seedKitchenStations(): void
    {
        if (! Schema::hasTable('kitchen_stations') || ! Schema::hasTable('kitchen_station_categories')) {
            return;
        }

        /** @var Collection<int, Outlet> $outlets */
        $outlets = Outlet::whereIn('code', ['TJH', 'CBN', 'BGT'])->get();

        if ($outlets->isEmpty()) {
            return;
        }

        $stationSort = ['Bar' => 1, 'Hot Kitchen' => 2, 'Pastry' => 3];

        $categoryNames = Category::pluck('id', 'name');

        $routes = [
            'Coffee' => 'Bar',
            'Non-Coffee' => 'Bar',
            'Makanan Ringan' => 'Pastry',
            'Dessert' => 'Pastry',
            'Makanan Berat' => 'Hot Kitchen',
        ];

        foreach ($outlets as $outlet) {
            $stations = [];

            foreach ($stationSort as $name => $sort) {
                $stations[$name] = KitchenStation::create([
                    'outlet_id' => $outlet->id,
                    'name' => $name,
                    'sort_order' => $sort,
                    'is_active' => true,
                ]);
            }

            foreach ($routes as $categoryName => $stationName) {
                $categoryId = $categoryNames[$categoryName] ?? null;

                if (! $categoryId) {
                    continue;
                }

                KitchenStationCategory::create([
                    'kitchen_station_id' => $stations[$stationName]->id,
                    'category_id' => $categoryId,
                    'outlet_id' => $outlet->id,
                ]);
            }
        }

        $this->command?->info('  - Kitchen stations seeded (Bar, Hot Kitchen, Pastry per outlet).');
    }

    private function seedPricingRules(Collection $products): void
    {
        $signature = $products->get('KOP-0003');
        $croissant = $products->get('SNK-0001');

        if ($signature) {
            PricingRule::create([
                'name' => 'Ngopi Pagi 10%',
                'kind' => PricingRule::KIND_STANDARD_DISCOUNT,
                'is_active' => true,
                'priority' => 10,
                'target_type' => PricingRule::TARGET_PRODUCT,
                'product_id' => $signature->id,
                'category_id' => null,
                'customer_scope' => PricingRule::SCOPE_ALL,
                'eligible_loyalty_tiers' => null,
                'discount_type' => PricingRule::TYPE_PERCENTAGE,
                'discount_value' => 10,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'preview_quantity_multiplier' => 1,
                'notes' => 'Demo: diskon kopi susu gula aren sebelum jam 10.',
                'created_by' => auth()->id(),
            ]);
        }

        if ($croissant) {
            $rule = PricingRule::create([
                'name' => 'Beli 3 Pastry Lebih Hemat',
                'kind' => PricingRule::KIND_QTY_BREAK,
                'is_active' => true,
                'priority' => 20,
                'target_type' => PricingRule::TARGET_PRODUCT,
                'product_id' => $croissant->id,
                'category_id' => null,
                'customer_scope' => PricingRule::SCOPE_ALL,
                'eligible_loyalty_tiers' => null,
                'discount_type' => PricingRule::TYPE_PERCENTAGE,
                'discount_value' => 0,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'preview_quantity_multiplier' => 1,
                'notes' => 'Demo: qty break pastry untuk sharing.',
                'created_by' => auth()->id(),
            ]);

            $rule->qtyBreaks()->createMany([
                ['min_qty' => 3, 'discount_type' => PricingRule::TYPE_PERCENTAGE, 'discount_value' => 5, 'sort_order' => 1],
                ['min_qty' => 6, 'discount_type' => PricingRule::TYPE_PERCENTAGE, 'discount_value' => 10, 'sort_order' => 2],
            ]);
        }

        if ($signature && $croissant) {
            $rule = PricingRule::create([
                'name' => 'Bundle Kopi Susu + Croissant',
                'kind' => PricingRule::KIND_BUNDLE_PRICE,
                'is_active' => true,
                'priority' => 30,
                'target_type' => PricingRule::TARGET_ALL,
                'product_id' => null,
                'category_id' => null,
                'customer_scope' => PricingRule::SCOPE_ALL,
                'eligible_loyalty_tiers' => null,
                'discount_type' => PricingRule::TYPE_FIXED_PRICE,
                'discount_value' => 42000,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'preview_quantity_multiplier' => 1,
                'notes' => 'Demo: paket sarapan kopi susu dan croissant.',
                'created_by' => auth()->id(),
            ]);

            $rule->bundleItems()->createMany([
                ['product_id' => $signature->id, 'quantity' => 1, 'sort_order' => 1],
                ['product_id' => $croissant->id, 'quantity' => 1, 'sort_order' => 2],
            ]);

            $buyGet = PricingRule::create([
                'name' => 'Beli 2 Kopi Susu Gratis Croissant',
                'kind' => PricingRule::KIND_BUY_X_GET_Y,
                'is_active' => true,
                'priority' => 40,
                'target_type' => PricingRule::TARGET_PRODUCT,
                'product_id' => $signature->id,
                'category_id' => null,
                'customer_scope' => PricingRule::SCOPE_ALL,
                'eligible_loyalty_tiers' => null,
                'discount_type' => PricingRule::TYPE_FIXED_AMOUNT,
                'discount_value' => 0,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'preview_quantity_multiplier' => 1,
                'notes' => 'Demo: buy x get y paket ngopi bareng.',
                'created_by' => auth()->id(),
            ]);

            $buyGet->buyGetItems()->createMany([
                ['product_id' => $signature->id, 'role' => PricingRuleBuyGetItem::ROLE_BUY, 'quantity' => 2, 'sort_order' => 1],
                ['product_id' => $croissant->id, 'role' => PricingRuleBuyGetItem::ROLE_GET, 'quantity' => 1, 'sort_order' => 2],
            ]);
        }

        $this->command?->info('  - Pricing rules seeded (ngopi pagi, qty break, bundle, buy-get).');
    }

    private function seedPriceLists(Collection $products): void
    {
        $list = PriceList::create([
            'name' => 'Harga Reseller Biji Kopi',
            'slug' => 'harga-reseller-biji-kopi',
            'customer_scope' => 'all',
            'customer_segment_id' => null,
            'is_active' => true,
            'priority' => 1,
            'notes' => 'Demo: harga reseller untuk biji kopi dan house blend.',
        ]);

        foreach (['RTL-0001', 'BBK-0001', 'BBK-0002'] as $barcode) {
            $product = $products->get($barcode);

            if (! $product) {
                continue;
            }

            $list->items()->create([
                'product_id' => $product->id,
                'price' => (int) round($product->sell_price * 0.85),
            ]);
        }

        $this->command?->info('  - Price list seeded (harga reseller biji kopi).');
    }

    private function seedCustomerSegments(Collection $customers): void
    {
        $regulars = CustomerSegment::create([
            'name' => 'Langganan Ngopi',
            'slug' => 'langganan-ngopi',
            'type' => CustomerSegment::TYPE_MANUAL,
            'is_active' => true,
            'description' => 'Demo: segmen manual pelanggan langganan harian.',
            'auto_rule_type' => null,
            'rule_config' => [],
        ]);

        $highSpender = CustomerSegment::create([
            'name' => 'Pembelanja Tinggi',
            'slug' => 'pembelanja-tinggi',
            'type' => CustomerSegment::TYPE_AUTO,
            'is_active' => true,
            'description' => 'Demo: segmen otomatis berdasarkan total belanja.',
            'auto_rule_type' => CustomerSegment::RULE_SPENDING,
            'rule_config' => ['min_total_spent' => 1000000],
        ]);

        $regularCustomer = $customers->get('Andi Nugraha');
        $highSpenderCustomer = $customers->get('Gina Putri');

        if ($regularCustomer) {
            CustomerSegmentMembership::create([
                'customer_id' => $regularCustomer->id,
                'customer_segment_id' => $regulars->id,
                'source' => CustomerSegmentMembership::SOURCE_MANUAL,
                'matched_at' => now(),
            ]);
        }

        if ($highSpenderCustomer) {
            CustomerSegmentMembership::create([
                'customer_id' => $highSpenderCustomer->id,
                'customer_segment_id' => $highSpender->id,
                'source' => CustomerSegmentMembership::SOURCE_AUTO,
                'matched_at' => now(),
            ]);
        }

        $this->command?->info('  - Customer segments seeded.');
    }

    private function seedCustomerCampaigns(Collection $customers): void
    {
        $campaign = CustomerCampaign::create([
            'name' => 'Promo Ngopi Sore',
            'type' => CustomerCampaign::TYPE_PROMO_BROADCAST,
            'status' => CustomerCampaign::STATUS_READY,
            'channel' => CustomerCampaign::CHANNEL_INTERNAL,
            'context_key' => 'promo-ngopi-sore-'.now()->format('Ymd'),
            'audience_filters' => ['segment' => 'langganan-ngopi'],
            'audience_snapshot' => $customers->take(2)->pluck('id')->all(),
            'message_template' => 'Halo {name}, ada promo ngopi sore di Cafeatrya. Tunjukkan pesan ini di kasir ya!',
            'processed_at' => null,
            'created_by' => auth()->id(),
        ]);

        foreach ($customers->take(2) as $customer) {
            CustomerCampaignLog::create([
                'customer_campaign_id' => $campaign->id,
                'customer_id' => $customer->id,
                'transaction_id' => null,
                'receivable_id' => null,
                'channel' => CustomerCampaign::CHANNEL_INTERNAL,
                'status' => CustomerCampaignLog::STATUS_PENDING,
                'payload' => ['name' => $customer->name],
                'sent_at' => null,
            ]);
        }

        $this->command?->info('  - Customer campaigns seeded.');
    }

    private function seedStockTransfers(Collection $products, array $warehouses, User $admin): void
    {
        $service = app(StockTransferService::class);

        $targets = [
            'BBK-0001' => 4,
            'BBK-0003' => 24,
            'BBK-0010' => 500,
        ];

        $items = [];
        foreach ($targets as $barcode => $qty) {
            $product = $products->get($barcode);

            if ($product) {
                $items[] = ['product_id' => $product->id, 'qty' => $qty];
            }
        }

        if (empty($items) || ! $warehouses['cbn']) {
            return;
        }

        $transfer = $service->createDraft([
            'source_warehouse_id' => $warehouses['pusat']->id,
            'destination_warehouse_id' => $warehouses['cbn']->id,
            'notes' => 'Demo: kiriman biji kopi, susu, dan cup ke Cafeatrya Cibinong.',
        ], $items, $admin->id);

        $service->send($transfer, $admin->id);
        $service->receive($transfer, $admin->id);

        $this->command?->info('  - Stock transfer completed (PUSAT → WH-CBN).');
    }

    /**
     * @param  array{groups: array<string, ModifierGroup>, items: array<string, Modifier>}  $modifiers
     */
    private function seedDineIn(Collection $products, Collection $customers, User $cashier, array $modifiers): void
    {
        $tjhOutletId = Warehouse::where('code', 'WH-TJH')->value('outlet_id');
        $cbnOutletId = Warehouse::where('code', 'WH-CBN')->value('outlet_id');

        if (! $tjhOutletId) {
            return;
        }

        $indoor = $this->createDineArea($tjhOutletId, 'Indoor', 1, [
            ['Meja 1', 'circle', 2, 10, 10],
            ['Meja 2', 'circle', 2, 30, 10],
            ['Meja 3', 'rectangle', 4, 10, 30],
            ['Meja 4', 'rectangle', 4, 30, 30],
        ]);

        $this->createDineArea($tjhOutletId, 'Teras', 2, [
            ['Meja 5', 'circle', 4, 10, 10],
            ['Meja 6', 'circle', 4, 30, 10],
        ]);

        $this->createDineArea($tjhOutletId, 'Bar', 3, [
            ['Meja 7', 'rectangle', 2, 10, 10],
            ['Meja 8', 'rectangle', 2, 30, 10],
        ]);

        if ($cbnOutletId) {
            $this->createDineArea($cbnOutletId, 'Indoor', 1, [
                ['Meja 1', 'rectangle', 4, 10, 10],
                ['Meja 2', 'rectangle', 4, 30, 10],
                ['Meja 3', 'circle', 2, 10, 30],
                ['Meja 4', 'circle', 2, 30, 30],
            ]);
        }

        $customer = $customers->get('Andi Nugraha');
        $signature = $products->get('KOP-0003');
        $croissant = $products->get('SNK-0001');
        $table = $indoor[0] ?? null;

        if (! $table) {
            return;
        }

        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'customer_id' => $customer?->id,
            'status' => DineOrder::STATUS_SUBMITTED,
            'notes' => 'Demo: pesanan dine-in sore, es kopi susu dan croissant.',
            'payment_option' => DineOrder::PAY_AT_COUNTER,
            'payment_method' => 'cash',
            'payment_status' => 'unpaid',
            'cashier_id' => $cashier->id,
            'subtotal' => 0,
            'item_count' => 0,
        ]);

        $subtotal = 0;
        $count = 0;

        $large = $modifiers['items']['Large'] ?? null;
        $iced = $modifiers['items']['Dingin'] ?? null;
        $sizeGroup = $modifiers['groups']['Ukuran'] ?? null;
        $tempGroup = $modifiers['groups']['Suhu'] ?? null;

        if ($signature) {
            $modifierDelta = (int) ($large?->price_delta ?? 0) + (int) ($iced?->price_delta ?? 0);

            $item = $order->items()->create([
                'product_id' => $signature->id,
                'unit_id' => null,
                'conversion_factor' => 1,
                'qty' => 2,
                'price' => (int) $signature->sell_price + $modifierDelta,
                'note' => 'Es sedikit',
            ]);

            if ($large && $sizeGroup) {
                $item->modifiers()->create([
                    'modifier_id' => $large->id,
                    'modifier_group_id' => $sizeGroup->id,
                    'group_name' => $sizeGroup->name,
                    'name' => $large->name,
                    'price_delta' => $large->price_delta,
                ]);
            }

            if ($iced && $tempGroup) {
                $item->modifiers()->create([
                    'modifier_id' => $iced->id,
                    'modifier_group_id' => $tempGroup->id,
                    'group_name' => $tempGroup->name,
                    'name' => $iced->name,
                    'price_delta' => $iced->price_delta,
                ]);
            }

            $subtotal += ((int) $signature->sell_price + $modifierDelta) * 2;
            $count += 2;
        }

        if ($croissant) {
            $order->items()->create([
                'product_id' => $croissant->id,
                'unit_id' => null,
                'conversion_factor' => 1,
                'qty' => 1,
                'price' => $croissant->sell_price,
                'note' => null,
            ]);
            $subtotal += (int) $croissant->sell_price;
            $count += 1;
        }

        $order->update(['subtotal' => $subtotal, 'item_count' => $count]);

        $service = app(DineOrderService::class);

        try {
            $service->accept($order);
        } catch (\Throwable $e) {
            $this->command?->warn('  - Dine-in accept skipped: '.$e->getMessage());
        }

        $this->command?->info('  - Dine-in areas, tables, and orders seeded.');
    }

    /**
     * @param  array<int, array{0: string, 1: string, 2: int, 3: int, 4: int}>  $tables
     * @return array<int, DiningTable>
     */
    private function createDineArea(int $outletId, string $name, int $sortOrder, array $tables): array
    {
        $area = DineArea::create([
            'outlet_id' => $outletId,
            'name' => $name,
            'sort_order' => $sortOrder,
            'is_active' => true,
        ]);

        $created = [];
        $order = 1;

        foreach ($tables as [$label, $shape, $capacity, $posX, $posY]) {
            $created[] = DiningTable::create([
                'dine_area_id' => $area->id,
                'name' => $label,
                'capacity' => $capacity,
                'pos_x' => $posX,
                'pos_y' => $posY,
                'shape' => $shape,
                'sort_order' => $order++,
                'is_active' => true,
            ]);
        }

        return $created;
    }

    private function seedDiscountApprovalLogs(User $cashier, User $admin): void
    {
        $transaction = Transaction::orderBy('id')->first();

        if (! $transaction) {
            return;
        }

        DiscountApprovalLog::create([
            'transaction_id' => $transaction->id,
            'cashier_id' => $cashier->id,
            'requested_discount' => 5000,
            'status' => 'approved',
            'responded_by' => $admin->id,
            'responded_at' => now(),
            'notes' => 'Demo: diskon disetujui supervisor.',
        ]);

        $this->command?->info('  - Discount approval log seeded.');
    }

    private function seedLoyaltyPointHistory(Collection $customers): void
    {
        $customer = $customers->get('Andi Nugraha');

        if (! $customer) {
            return;
        }

        LoyaltyPointHistory::create([
            'customer_id' => $customer->id,
            'transaction_id' => null,
            'type' => LoyaltyPointHistory::TYPE_EARN,
            'points_delta' => 50,
            'balance_after' => $customer->loyalty_points + 50,
            'amount_delta' => 500000,
            'reference' => 'Demo earn',
            'notes' => 'Demo: riwayat poin loyalty kunjungan akhir pekan.',
        ]);

        $this->command?->info('  - Loyalty point history seeded.');
    }
}
