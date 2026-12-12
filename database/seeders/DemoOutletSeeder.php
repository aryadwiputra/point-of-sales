<?php

namespace Database\Seeders;

use App\Models\Outlet;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;

class DemoOutletSeeder extends Seeder
{
    /**
     * Demo network: one central kitchen plus three Cafeatrya outlets in Bogor.
     */
    public function run(): void
    {
        $outlets = [
            [
                'code' => 'PUSAT',
                'name' => 'Dapur Pusat Cafeatrya',
                'sales' => false,
                'address' => 'Jl. Raya Tajurhalang No. 21, Tajurhalang, Kabupaten Bogor',
                'phone' => '0251-8765432',
                'warehouse' => ['code' => 'PUSAT', 'name' => 'Dapur & Gudang Pusat', 'type' => 'main'],
            ],
            [
                'code' => 'TJH',
                'name' => 'Cafeatrya Tajurhalang',
                'sales' => true,
                'address' => 'Jl. Raya Tajurhalang No. 21, Tajurhalang, Kabupaten Bogor',
                'phone' => '0251-8765432',
                'warehouse' => ['code' => 'WH-TJH', 'name' => 'Gudang Cafeatrya Tajurhalang', 'type' => 'branch'],
            ],
            [
                'code' => 'CBN',
                'name' => 'Cafeatrya Cibinong',
                'sales' => true,
                'address' => 'Jl. Raya Cibinong No. 88, Cibinong, Kabupaten Bogor',
                'phone' => '0251-8654321',
                'warehouse' => ['code' => 'WH-CBN', 'name' => 'Gudang Cafeatrya Cibinong', 'type' => 'branch'],
            ],
            [
                'code' => 'BGT',
                'name' => 'Cafeatrya Bogor Tengah',
                'sales' => true,
                'address' => 'Jl. Pajajaran No. 45, Bogor Tengah, Kota Bogor',
                'phone' => '0251-8321100',
                'warehouse' => ['code' => 'WH-BGT', 'name' => 'Gudang Cafeatrya Bogor Tengah', 'type' => 'branch'],
            ],
        ];

        foreach ($outlets as $row) {
            $outlet = Outlet::updateOrCreate(
                ['code' => $row['code']],
                [
                    'name' => $row['name'],
                    'is_active' => true,
                    'is_sales_enabled' => $row['sales'],
                    'address' => $row['address'],
                    'phone' => $row['phone'],
                    'email' => strtolower($row['code']).'@cafeatrya.test',
                ],
            );

            Warehouse::updateOrCreate(
                ['code' => $row['warehouse']['code']],
                [
                    'outlet_id' => $outlet->id,
                    'name' => $row['warehouse']['name'],
                    'type' => $row['warehouse']['type'],
                    'is_active' => true,
                    'sort_order' => $row['code'] === 'PUSAT' ? 0 : 1,
                ],
            );
        }
    }
}
