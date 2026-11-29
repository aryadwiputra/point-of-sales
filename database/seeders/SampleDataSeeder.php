<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerVoucher;
use App\Models\Payable;
use App\Models\PayablePayment;
use App\Models\Product;
use App\Models\ProductWarehouse;
use App\Models\Receivable;
use App\Models\ReceivablePayment;
use App\Models\Supplier;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SampleDataSeeder extends Seeder
{
    /**
     * Share of a product's central stock that each outlet carries on the shelf.
     */
    private const OUTLET_STOCK_FACTOR = [
        'WH-TJH' => 0.5,
        'WH-CBN' => 0.35,
        'WH-BGT' => 0.25,
    ];

    public function run(): void
    {
        $warehouses = Warehouse::whereIn('code', ['PUSAT', 'WH-TJH', 'WH-CBN', 'WH-BGT'])
            ->get()
            ->keyBy('code');

        if ($warehouses->count() < 4) {
            $this->command?->warn('Skipping SampleDataSeeder because demo warehouses are missing.');

            return;
        }

        $this->prepareStorage();

        $this->command?->info('Seeding Cafeatrya menu, customers, and transactions...');

        $customers = $this->seedCustomers();
        $suppliers = $this->seedSuppliers();
        $categories = $this->seedCategories();
        $products = $this->seedProducts($categories);

        $this->seedWarehouseStock($products, $warehouses);

        $vouchers = $this->seedCustomerVouchers($customers);

        $this->seedTransactions($products, $customers, $vouchers, $warehouses);
        $this->seedReceivables($customers);
        $this->seedPayables($suppliers);

        $this->command?->info('  - Menu: '.$products->count().' produk, '.$categories->count().' kategori F&B.');
    }

    private function prepareStorage(): void
    {
        $disk = Storage::disk('public');

        $disk->deleteDirectory('products');
        $disk->deleteDirectory('category');
        $disk->makeDirectory('products');
        $disk->makeDirectory('category');
    }

    private function copyPhoto(string $folder, string $file): ?string
    {
        $source = database_path('seeders/assets/menu/'.$file.'.jpg');

        if (! is_file($source)) {
            $this->command?->warn('  - Missing demo photo: '.$file.'.jpg');

            return null;
        }

        Storage::disk('public')->put($folder.'/'.$file.'.jpg', file_get_contents($source));

        return $file.'.jpg';
    }

    /**
     * @return \Illuminate\Support\Collection<string, Customer>
     */
    private function seedCustomers()
    {
        $rows = [
            ['name' => 'Andi Nugraha', 'no_telp' => '081234567801', 'address' => 'Jl. Raya Tajurhalang No. 8, Bogor', 'member' => true, 'tier' => 'gold', 'points' => 320, 'spent' => 2400000, 'count' => 26],
            ['name' => 'Bunga Maharani', 'no_telp' => '081234567802', 'address' => 'Jl. Mayor Oking No. 45, Cibinong, Bogor', 'member' => true, 'tier' => 'silver', 'points' => 140, 'spent' => 980000, 'count' => 12],
            ['name' => 'Cici Amelia', 'no_telp' => '081234567803', 'address' => 'Jl. Pajajaran No. 12, Bogor Tengah', 'member' => true, 'tier' => 'regular', 'points' => 35, 'spent' => 310000, 'count' => 5],
            ['name' => 'Davin Pradipta', 'no_telp' => '081234567804', 'address' => 'Jl. Tegar Beriman, Cibinong, Bogor', 'member' => true, 'tier' => 'silver', 'points' => 95, 'spent' => 720000, 'count' => 9],
            ['name' => 'Eko Saputra', 'no_telp' => '081234567805', 'address' => 'Jl. Raya Jakarta-Bogor KM 45, Cibinong', 'member' => true, 'tier' => 'gold', 'points' => 260, 'spent' => 1850000, 'count' => 21],
            ['name' => 'Fitri Lestari', 'no_telp' => '081234567806', 'address' => 'Perumahan Tajurhalang Makmur Blok C2, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'Gina Putri', 'no_telp' => '081234567807', 'address' => 'Jl. Suryakencana No. 77, Bogor Tengah', 'member' => true, 'tier' => 'platinum', 'points' => 610, 'spent' => 4300000, 'count' => 44],
            ['name' => 'Hendra Wijaya', 'no_telp' => '081234567808', 'address' => 'Jl. Raya Cibinong No. 120, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'PT Sentul Teknologi', 'no_telp' => '02187901234', 'address' => 'Kawasan Industri Sentul, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
            ['name' => 'Kantor Kecamatan Cibinong', 'no_telp' => '02187654321', 'address' => 'Jl. KSR Dadi Kusmayadi, Cibinong, Bogor', 'member' => false, 'tier' => null, 'points' => 0, 'spent' => 0, 'count' => 0],
        ];

        foreach ($rows as $index => $row) {
            Customer::create([
                'name' => $row['name'],
                'no_telp' => $row['no_telp'],
                'address' => $row['address'],
                'is_loyalty_member' => $row['member'],
                'member_code' => $row['member'] ? 'CAT-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT) : null,
                'loyalty_tier' => $row['tier'] ?? 'regular',
                'loyalty_points' => $row['points'],
                'loyalty_total_spent' => $row['spent'],
                'loyalty_transaction_count' => $row['count'],
                'loyalty_member_since' => $row['member'] ? now()->subMonths(8)->toDateString() : null,
            ]);
        }

        return Customer::orderBy('id')->get()->keyBy('name');
    }

    /**
     * @return \Illuminate\Support\Collection<string, Supplier>
     */
    private function seedSuppliers()
    {
        $rows = [
            ['name' => 'PT Kopi Nusantara', 'phone' => '02177881234', 'email' => 'sales@kopinusantara.test', 'address' => 'Jl. Raya Bogor KM 30, Jakarta Timur'],
            ['name' => 'CV Susu Segar Puncak', 'phone' => '02518331122', 'email' => 'order@sususegarpuncak.test', 'address' => 'Jl. Raya Puncak KM 12, Cisarua, Bogor'],
            ['name' => 'PT Kemasan Andalan', 'phone' => '02187905678', 'email' => 'halo@kemasanandalan.test', 'address' => 'Kawasan Industri Sentul, Bogor'],
            ['name' => 'UD Sayur & Daging Puncak', 'phone' => '02518339900', 'email' => 'admin@sayurdagingpuncak.test', 'address' => 'Pasar Induk Caringin, Bogor'],
            ['name' => 'Bogor Bakery Supply', 'phone' => '02518345566', 'email' => 'sales@bogorbakery.test', 'address' => 'Jl. Pajajaran No. 210, Bogor'],
        ];

        foreach ($rows as $row) {
            Supplier::create($row);
        }

        return Supplier::orderBy('id')->get()->keyBy('name');
    }

    /**
     * @return \Illuminate\Support\Collection<string, Category>
     */
    private function seedCategories()
    {
        $rows = [
            'coffee' => ['name' => 'Coffee', 'description' => 'Espresso based dan manual brew dari biji arabika Gayo serta robusta Puncak.'],
            'non-coffee' => ['name' => 'Non-Coffee', 'description' => 'Matcha, cokelat, teh, dan minuman segar tanpa kopi.'],
            'makanan-ringan' => ['name' => 'Makanan Ringan', 'description' => 'Pastry, gorengan, dan camilan pendamping kopi.'],
            'makanan-berat' => ['name' => 'Makanan Berat', 'description' => 'Nasi, mie, ayam, pasta, dan sandwich porsi kenyang.'],
            'dessert' => ['name' => 'Dessert', 'description' => 'Kue dan hidangan penutup rumahan.'],
            'bahan-baku' => ['name' => 'Bahan Baku', 'description' => 'Biji kopi, susu, sirup, bahan dapur, dan kemasan operasional.'],
            'retail' => ['name' => 'Retail', 'description' => 'Produk siap bawa pulang: biji kopi, tumbler, dan merchandise.'],
        ];

        $categories = collect();

        foreach ($rows as $slug => $row) {
            $categories->put($slug, Category::create([
                'name' => $row['name'],
                'description' => $row['description'],
                'image' => $this->copyPhoto('category', 'cat-'.$slug),
            ]));
        }

        return $categories;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Category>  $categories
     * @return \Illuminate\Support\Collection<string, Product>
     */
    private function seedProducts($categories)
    {
        $rows = [
            ['KOP-0001', 'coffee', 'Espresso', 'Satu shot espresso dari house blend arabika Gayo dan robusta Puncak.', 4500, 18000, 120],
            ['KOP-0002', 'coffee', 'Americano', 'Espresso dengan air panas atau es, pilihan ukuran regular.', 5000, 20000, 120],
            ['KOP-0003', 'coffee', 'Kopi Susu Gula Aren', 'Best seller: espresso, susu segar, dan gula aren cair khas Puncak.', 8000, 24000, 100],
            ['KOP-0004', 'coffee', 'Cappuccino', 'Espresso dengan microfoam tebal dan latte art.', 9000, 26000, 90],
            ['KOP-0005', 'coffee', 'Caffe Latte', 'Espresso dengan susu steamed, lembut dan creamy.', 9000, 26000, 90],
            ['KOP-0006', 'coffee', 'Caramel Macchiato', 'Latte dengan sirup vanila dan saus karamel.', 11000, 30000, 80],
            ['KOP-0007', 'coffee', 'V60 Single Origin', 'Manual brew V60, biji single origin Gayo, diseduh per gelas.', 12000, 32000, 60],
            ['KOP-0008', 'coffee', 'Cold Brew', 'Kopi seduh dingin 18 jam, disajikan dengan es batu.', 9000, 28000, 70],
            ['KOP-0009', 'coffee', 'Affogato', 'Es krim vanila disiram satu shot espresso panas.', 12000, 30000, 50],

            ['NCP-0001', 'non-coffee', 'Matcha Latte', 'Matcha grade premium dengan susu segar.', 11000, 28000, 70],
            ['NCP-0002', 'non-coffee', 'Chocolate', 'Cokelat hitam lokal dengan susu steamed.', 9000, 26000, 80],
            ['NCP-0003', 'non-coffee', 'Teh Tarik', 'Teh hitam kental dengan susu, ditarik sampai berbusa.', 6000, 22000, 90],
            ['NCP-0004', 'non-coffee', 'Lemon Tea', 'Teh hitam dingin dengan perasan lemon segar.', 5000, 20000, 100],
            ['NCP-0005', 'non-coffee', 'Strawberry Squash', 'Soda dengan sirup stroberi dan potongan buah segar.', 7000, 24000, 80],
            ['NCP-0006', 'non-coffee', 'Air Mineral', 'Air mineral botol 600 ml.', 3000, 8000, 240],

            ['SNK-0001', 'makanan-ringan', 'Croissant Butter', 'Croissant butter panggang, renyah di luar dan lembut di dalam.', 9000, 22000, 40],
            ['SNK-0002', 'makanan-ringan', 'Pain au Chocolat', 'Pastry berlapis dengan isian cokelat batang.', 10000, 24000, 36],
            ['SNK-0003', 'makanan-ringan', 'Cinnamon Roll', 'Roti gulung kayu manis dengan cream cheese glaze.', 8000, 22000, 40],
            ['SNK-0004', 'makanan-ringan', 'French Fries', 'Kentang goreng renyah dengan saus mayo dan sambal.', 8000, 25000, 60],
            ['SNK-0005', 'makanan-ringan', 'Pisang Goreng Keju', 'Pisang goreng hangat dengan keju parut dan susu kental.', 7000, 24000, 50],
            ['SNK-0006', 'makanan-ringan', 'Tahu Crispy', 'Tahu goreng crispy dengan sambal kecap.', 6000, 20000, 50],

            ['MKN-0001', 'makanan-berat', 'Nasi Goreng Kampung', 'Nasi goreng dengan telur, ayam suwir, dan kerupuk.', 14000, 38000, 45],
            ['MKN-0002', 'makanan-berat', 'Mie Goreng Jawa', 'Mie goreng bumbu Jawa dengan ayam dan telur.', 12000, 36000, 45],
            ['MKN-0003', 'makanan-berat', 'Ayam Geprek Sambal Matah', 'Ayam crispy digeprek sambal matah Bali, dengan nasi.', 16000, 42000, 40],
            ['MKN-0004', 'makanan-berat', 'Rice Bowl Chicken Katsu', 'Nasi dengan chicken katsu dan saus teriyaki.', 17000, 45000, 40],
            ['MKN-0005', 'makanan-berat', 'Spaghetti Aglio Olio', 'Spaghetti dengan bawang putih, cabai, dan olive oil.', 14000, 42000, 30],
            ['MKN-0006', 'makanan-berat', 'Chicken Steak', 'Steak ayam dengan saus lada hitam, kentang, dan sayur.', 22000, 55000, 25],
            ['MKN-0007', 'makanan-berat', 'Club Sandwich', 'Triple decker dengan ayam, telur, dan sayur, plus kentang.', 15000, 40000, 30],

            ['DSR-0001', 'dessert', 'Cheesecake Slice', 'Cheesecake panggang dengan selai stroberi.', 12000, 32000, 24],
            ['DSR-0002', 'dessert', 'Brownies Fudge', 'Brownies cokelat pekat dengan topping kacang.', 10000, 28000, 30],
            ['DSR-0003', 'dessert', 'Banana Split', 'Pisang, es krim vanila, cokelat, dan kacang.', 10000, 30000, 20],
            ['DSR-0004', 'dessert', 'Panna Cotta', 'Panna cotta susu dengan saus markisa.', 11000, 30000, 20],

            ['BBK-0001', 'bahan-baku', 'Biji Kopi Arabika Gayo 1kg', 'Green bean arabika Gayo, medium roast, kemasan 1 kg.', 150000, 180000, 24],
            ['BBK-0002', 'bahan-baku', 'Biji Kopi Robusta Puncak 1kg', 'Robusta Puncak Bogor, dark roast, kemasan 1 kg.', 95000, 120000, 24],
            ['BBK-0003', 'bahan-baku', 'Susu UHT Full Cream 1L', 'Susu UHT full cream untuk latte dan kopi susu.', 17000, 20000, 96],
            ['BBK-0004', 'bahan-baku', 'Oat Milk 1L', 'Susu oat untuk pelanggan plant based.', 38000, 45000, 48],
            ['BBK-0005', 'bahan-baku', 'Gula Aren 1kg', 'Gula aren asli Puncak, dipakai untuk kopi susu.', 28000, 35000, 30],
            ['BBK-0006', 'bahan-baku', 'Sirup Vanila 750ml', 'Sirup vanila untuk caramel macchiato dan latte.', 45000, 55000, 24],
            ['BBK-0007', 'bahan-baku', 'Beras Premium 5kg', 'Beras premium untuk nasi goreng dan rice bowl.', 62000, 75000, 30],
            ['BBK-0008', 'bahan-baku', 'Telur Ayam 1kg', 'Telur ayam segar dari peternak Cisarua.', 26000, 30000, 40],
            ['BBK-0009', 'bahan-baku', 'Minyak Goreng 2L', 'Minyak goreng untuk ayam crispy dan gorengan.', 33000, 38000, 36],
            ['BBK-0010', 'bahan-baku', 'Cup Plastik 16oz', 'Cup plastik 16oz untuk minuman dingin, per pcs.', 550, 800, 2000],
            ['BBK-0011', 'bahan-baku', 'Cup Kertas 8oz', 'Cup kertas 8oz untuk minuman panas, per pcs.', 600, 900, 2000],
            ['BBK-0012', 'bahan-baku', 'Paper Bag', 'Paper bag untuk takeaway, per pcs.', 320, 500, 1500],

            ['RTL-0001', 'retail', 'House Blend 250g', 'House blend Cafeatrya, roasted weekly, kemasan 250 g.', 45000, 65000, 40],
            ['RTL-0002', 'retail', 'Tumbler Cafeatrya', 'Tumbler stainless 500 ml dengan logo Cafeatrya.', 95000, 150000, 30],
            ['RTL-0003', 'retail', 'Tote Bag Cafeatrya', 'Tote bag kanvas untuk belanja dan merchandise.', 42000, 75000, 25],
        ];

        $products = collect();

        foreach ($rows as [$barcode, $categorySlug, $title, $description, $buyPrice, $sellPrice, $stock]) {
            $products->put($barcode, Product::create([
                'category_id' => $categories->get($categorySlug)->id,
                'image' => $this->copyPhoto('products', $barcode),
                'barcode' => $barcode,
                'sku' => $barcode,
                'title' => $title,
                'description' => $description,
                'buy_price' => $buyPrice,
                'sell_price' => $sellPrice,
                'stock' => $stock,
                'tax_rate' => 0,
                'min_stock' => max(1, (int) floor($stock * 0.1)),
                'max_stock' => $stock * 4,
            ]));
        }

        return $products;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     * @param  \Illuminate\Support\Collection<string, Warehouse>  $warehouses
     */
    private function seedWarehouseStock($products, $warehouses): void
    {
        $pusat = $warehouses->get('PUSAT');

        foreach ($products as $product) {
            $branchStock = [];

            foreach (self::OUTLET_STOCK_FACTOR as $code => $factor) {
                $warehouse = $warehouses->get($code);
                if ($warehouse) {
                    $branchStock[$warehouse->id] = max(3, (int) floor((int) $product->stock * $factor));
                }
            }

            ProductWarehouse::updateOrCreate(
                ['product_id' => $product->id, 'warehouse_id' => $pusat->id],
                ['stock' => (int) $product->stock]
            );

            foreach ($branchStock as $warehouseId => $stock) {
                ProductWarehouse::updateOrCreate(
                    ['product_id' => $product->id, 'warehouse_id' => $warehouseId],
                    ['stock' => $stock]
                );
            }

            $product->update([
                'stock' => (int) $product->warehouses()->sum('product_warehouse.stock'),
            ]);
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     * @return \Illuminate\Support\Collection<string, CustomerVoucher>
     */
    private function seedCustomerVouchers($customers)
    {
        $rows = [
            ['VCR-ANDI10', 'Andi Nugraha', 'Diskon 10% Member Andi', 'percentage', 10, 50000, now()->addMonths(2)],
            ['VCR-BUNGA5', 'Bunga Maharani', 'Potongan Rp5.000 Bunga', 'fixed_amount', 5000, 30000, now()->addWeeks(3)],
            ['VCR-EKO25', 'Eko Saputra', 'Potongan Rp25.000 Eko', 'fixed_amount', 25000, 150000, now()->addMonth()],
        ];

        $vouchers = collect();

        foreach ($rows as [$code, $customerName, $name, $type, $value, $minimum, $expiresAt]) {
            $customer = $customers->get($customerName);

            if (! $customer) {
                continue;
            }

            $vouchers->put($code, CustomerVoucher::create([
                'customer_id' => $customer->id,
                'code' => $code,
                'name' => $name,
                'discount_type' => $type,
                'discount_value' => $value,
                'minimum_order' => $minimum,
                'is_active' => true,
                'starts_at' => now()->subWeeks(2)->toDateString(),
                'expires_at' => $expiresAt->toDateString(),
            ]));
        }

        return $vouchers;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     * @param  \Illuminate\Support\Collection<string, CustomerVoucher>  $vouchers
     * @param  \Illuminate\Support\Collection<string, Warehouse>  $warehouses
     */
    private function seedTransactions($products, $customers, $vouchers, $warehouses): void
    {
        $cashier = User::where('email', 'cashier@gmail.com')->first();
        $barista = User::where('email', 'barista@gmail.com')->first();
        $barista2 = User::where('email', 'barista2@gmail.com')->first();

        if (! $cashier || ! $barista || ! $barista2) {
            $this->command?->warn('  - Demo cashier accounts are missing, skipping transactions.');

            return;
        }

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['KOP-0003', 2], ['SNK-0001', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(8, 40),
            invoice: 'INV-TJH-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: $customers->get('Andi Nugraha'),
            lines: [['KOP-0004', 1], ['MKN-0001', 1]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->setTime(10, 15),
            invoice: 'INV-TJH-0002',
            products: $products,
            voucher: $vouchers->get('VCR-ANDI10'),
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['KOP-0002', 2], ['SNK-0004', 1]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(13, 20),
            invoice: 'INV-TJH-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: $customers->get('Gina Putri'),
            lines: [['MKN-0006', 1], ['NCP-0004', 1]],
            paymentMethod: 'bank_transfer',
            orderType: 'in_store',
            createdAt: now()->subDay()->setTime(16, 5),
            invoice: 'INV-TJH-0004',
            products: $products,
        );

        $this->createTransaction(
            cashier: $cashier,
            warehouse: $warehouses->get('WH-TJH'),
            customer: null,
            lines: [['NCP-0001', 1], ['DSR-0001', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->subDays(2)->setTime(9, 10),
            invoice: 'INV-TJH-0005',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['KOP-0007', 1], ['SNK-0002', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(9, 0),
            invoice: 'INV-CBN-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('Bunga Maharani'),
            lines: [['MKN-0004', 2], ['NCP-0006', 2]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->setTime(11, 30),
            invoice: 'INV-CBN-0002',
            products: $products,
            voucher: $vouchers->get('VCR-BUNGA5'),
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['KOP-0003', 3], ['SNK-0005', 2]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(14, 0),
            invoice: 'INV-CBN-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: null,
            lines: [['NCP-0003', 1], ['SNK-0006', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->subDays(2)->setTime(15, 40),
            invoice: 'INV-CBN-0004',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: null,
            lines: [['KOP-0004', 1], ['SNK-0003', 1]],
            paymentMethod: 'cash',
            orderType: 'in_store',
            createdAt: now()->setTime(8, 20),
            invoice: 'INV-BGT-0001',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: null,
            lines: [['MKN-0003', 1], ['KOP-0003', 1], ['DSR-0002', 1]],
            paymentMethod: 'qris',
            orderType: 'in_store',
            createdAt: now()->subDay()->setTime(12, 0),
            invoice: 'INV-BGT-0002',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista2,
            warehouse: $warehouses->get('WH-BGT'),
            customer: $customers->get('Cici Amelia'),
            lines: [['MKN-0007', 1], ['NCP-0004', 2]],
            paymentMethod: 'cash',
            orderType: 'takeaway',
            createdAt: now()->subDay()->setTime(10, 0),
            invoice: 'INV-BGT-0003',
            products: $products,
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('Kantor Kecamatan Cibinong'),
            lines: [['MKN-0001', 30], ['KOP-0003', 30], ['NCP-0006', 30]],
            paymentMethod: 'bank_transfer',
            orderType: 'delivery',
            createdAt: now()->setTime(8, 15),
            invoice: 'INV-CBN-0005',
            products: $products,
            paymentStatus: 'unpaid',
        );

        $this->createTransaction(
            cashier: $barista,
            warehouse: $warehouses->get('WH-CBN'),
            customer: $customers->get('PT Sentul Teknologi'),
            lines: [['MKN-0004', 20], ['NCP-0004', 20], ['DSR-0001', 10]],
            paymentMethod: 'bank_transfer',
            orderType: 'delivery',
            createdAt: now()->subDays(2)->setTime(9, 0),
            invoice: 'INV-CBN-0006',
            products: $products,
            paymentStatus: 'partial',
        );

        $this->command?->info('  - 14 transaksi demo tersebar di 3 outlet.');
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Product>  $products
     */
    private function createTransaction(
        User $cashier,
        Warehouse $warehouse,
        ?Customer $customer,
        array $lines,
        string $paymentMethod,
        string $orderType,
        $createdAt,
        string $invoice,
        $products,
        ?CustomerVoucher $voucher = null,
        string $paymentStatus = 'paid',
        bool $applyVoucher = true,
    ): Transaction {
        $subtotal = 0;
        $prepared = [];

        foreach ($lines as [$barcode, $qty]) {
            $product = $products->get($barcode);

            if (! $product) {
                continue;
            }

            $lineTotal = (int) $product->sell_price * $qty;
            $subtotal += $lineTotal;
            $prepared[] = ['product' => $product, 'qty' => $qty, 'total' => $lineTotal];
        }

        $voucherDiscount = 0;

        if ($voucher && $applyVoucher && $subtotal >= (int) $voucher->minimum_order) {
            $voucherDiscount = $voucher->discount_type === 'percentage'
                ? (int) floor($subtotal * ((float) $voucher->discount_value / 100))
                : (int) $voucher->discount_value;
            $voucherDiscount = min($voucherDiscount, $subtotal);
        }

        $grandTotal = $subtotal - $voucherDiscount;
        $isUnpaid = in_array($paymentStatus, ['unpaid', 'partial'], true);

        $transaction = Transaction::create([
            'cashier_id' => $cashier->id,
            'customer_id' => $customer?->id,
            'warehouse_id' => $warehouse->id,
            'invoice' => $invoice,
            'cash' => $isUnpaid ? 0 : $grandTotal,
            'change' => 0,
            'discount' => 0,
            'grand_total' => $grandTotal,
            'payment_method' => $paymentMethod,
            'payment_status' => $paymentStatus,
            'order_type' => $orderType,
            'customer_voucher_discount' => $voucherDiscount,
            'customer_voucher_code' => $voucherDiscount > 0 ? $voucher->code : null,
            'customer_voucher_name' => $voucherDiscount > 0 ? $voucher->name : null,
            'loyalty_points_earned' => $customer && $customer->is_loyalty_member
                ? (int) floor($grandTotal / 10000)
                : 0,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);

        foreach ($prepared as $row) {
            $transaction->details()->create([
                'product_id' => $row['product']->id,
                'qty' => $row['qty'],
                'price' => $row['total'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            $transaction->profits()->create([
                'total' => ((int) $row['product']->sell_price - (int) $row['product']->buy_price) * $row['qty'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            ProductWarehouse::where('product_id', $row['product']->id)
                ->where('warehouse_id', $warehouse->id)
                ->decrement('stock', $row['qty']);

            $row['product']->update([
                'stock' => (int) $row['product']->warehouses()->sum('product_warehouse.stock'),
            ]);
        }

        return $transaction;
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Customer>  $customers
     */
    private function seedReceivables($customers): void
    {
        $admin = User::where('email', 'arya@gmail.com')->first();

        foreach ([
            ['INV-CBN-0005', 'RCV-INV-CBN-0005', 'unpaid', 0, now()->addDays(14)->toDateString(), 'Katering rapat koordinasi kecamatan, 30 porsi.'],
            ['INV-CBN-0006', 'RCV-INV-CBN-0006', 'partial', 500000, now()->addDays(7)->toDateString(), 'Katering kantor, DP 50% diterima.'],
        ] as [$invoice, $receivableInvoice, $status, $paid, $dueDate, $note]) {
            $transaction = Transaction::where('invoice', $invoice)->first();

            if (! $transaction) {
                continue;
            }

            $receivable = Receivable::create([
                'customer_id' => $transaction->customer_id,
                'transaction_id' => $transaction->id,
                'invoice' => $receivableInvoice,
                'total' => (int) $transaction->grand_total,
                'paid' => $paid,
                'due_date' => $dueDate,
                'status' => $status,
                'note' => $note,
                'created_at' => $transaction->created_at,
                'updated_at' => $transaction->created_at,
            ]);

            if ($paid > 0) {
                ReceivablePayment::create([
                    'receivable_id' => $receivable->id,
                    'paid_at' => now()->subDays(2)->toDateString(),
                    'amount' => $paid,
                    'method' => 'bank_transfer',
                    'user_id' => $admin?->id,
                    'note' => 'DP katering via transfer BCA.',
                ]);
            }
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<string, Supplier>  $suppliers
     */
    private function seedPayables($suppliers): void
    {
        $admin = User::where('email', 'arya@gmail.com')->first();
        $supplier = $suppliers->get('CV Susu Segar Puncak');

        if (! $supplier) {
            return;
        }

        $payable = Payable::create([
            'supplier_id' => $supplier->id,
            'document_number' => 'INV-SSG-2026-0912',
            'total' => 1500000,
            'paid' => 500000,
            'due_date' => now()->addDays(10)->toDateString(),
            'status' => 'partial',
            'note' => 'Pembelian susu UHT dan oat milk minggu ini.',
        ]);

        PayablePayment::create([
            'payable_id' => $payable->id,
            'paid_at' => now()->subDays(3)->toDateString(),
            'amount' => 500000,
            'method' => 'bank_transfer',
            'user_id' => $admin?->id,
            'note' => 'Pembayaran termin pertama.',
        ]);
    }
}