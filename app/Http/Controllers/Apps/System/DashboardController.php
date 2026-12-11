<?php

namespace App\Http\Controllers\Apps\System;

use App\Http\Controllers\Controller;
use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Profit;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Services\CashierShiftService;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(CashierShiftService $cashierShiftService, OutletAccessService $outletAccessService)
    {
        $warehouseIds = $outletAccessService->warehousesFor(request()->user())->pluck('id');
        $activeOutlet = $outletAccessService->activeOutlet(request());
        if ($activeOutlet) {
            $warehouseIds = $outletAccessService->warehousesFor(request()->user())
                ->where('outlet_id', $activeOutlet->id)
                ->pluck('id');
        }
        $includeLegacy = Outlet::active()->count() <= 1;
        $scope = fn ($query, $column = 'warehouse_id') => $query->where(function ($q) use ($warehouseIds, $includeLegacy, $column) {
            $q->whereIn($column, $warehouseIds);
            if ($includeLegacy) {
                $q->orWhereNull($column);
            }
        });
        $scopeTransactions = fn ($query) => $scope($query);
        $scopeProfits = fn ($query) => $query->whereHas('transaction', fn ($q) => $scope($q));
        $scopeDetails = fn ($query) => $query->whereHas('transaction', fn ($q) => $scope($q));

        $totalCategories = Category::count();
        $totalProducts = Product::count();
        $totalCustomers = Customer::count();

        $todayStart = Carbon::today()->startOfDay();
        $todayEnd = Carbon::today()->endOfDay();
        $monthStart = Carbon::now()->startOfMonth();
        $monthEnd = Carbon::now()->endOfMonth();

        // Merge the all-time / today / month aggregates into one pass per table
        // instead of ~8 separate full scans.
        $aggregate = $scopeTransactions(Transaction::query())
            ->selectRaw('
                COUNT(*) as total_transactions,
                COALESCE(SUM(grand_total), 0) as total_revenue,
                AVG(grand_total) as average_order,
                SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 ELSE 0 END) as today_transactions,
                COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN grand_total ELSE 0 END), 0) as today_sales,
                COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN grand_total ELSE 0 END), 0) as current_month_sales
            ', [$todayStart, $todayEnd, $todayStart, $todayEnd, $monthStart, $monthEnd])
            ->first();

        $profitAggregate = $scopeProfits(Profit::query())
            ->selectRaw('
                COALESCE(SUM(total), 0) as total_profit,
                COALESCE(SUM(CASE WHEN created_at >= ? AND created_at <= ? THEN total ELSE 0 END), 0) as today_profit
            ', [$todayStart, $todayEnd])
            ->first();

        // Monthly Target (from settings)
        $monthlyTarget = Setting::getForOutlet(
            'monthly_sales_target',
            $outletAccessService->activeOutlet(request()),
            0
        );

        $revenueTrend = $scopeTransactions(Transaction::selectRaw('DATE(created_at) as date, SUM(grand_total) as total'))
            ->groupBy('date')
            ->orderBy('date', 'desc')
            ->take(12)
            ->get()
            ->map(function ($row) {
                return [
                    'date' => $row->date,
                    'label' => Carbon::parse($row->date)->format('d M'),
                    'total' => (int) $row->total,
                ];
            })
            ->reverse()
            ->values();

        $topProducts = $scopeDetails(TransactionDetail::select('product_id', DB::raw('SUM(qty) as qty'), DB::raw('SUM(price) as total')))
            ->with('product:id,title,sku')
            ->groupBy('product_id')
            ->orderByDesc('qty')
            ->take(3)
            ->get()
            ->map(function ($detail) {
                return [
                    'name' => $detail->product?->title ?? 'Produk terhapus',
                    'sku' => $detail->product?->sku ?? '-',
                    'qty' => (int) $detail->qty,
                    'total' => (int) $detail->total,
                ];
            });

        // New: Low Stock Products (stock < 10)
        $lowStockProducts = Product::query()
            ->joinSub(
                DB::table('product_warehouse')
                    ->select('product_id', DB::raw('SUM(stock) as warehouse_stock'))
                    ->whereIn('warehouse_id', $warehouseIds)
                    ->groupBy('product_id'),
                'warehouse_totals',
                fn ($join) => $join->on('warehouse_totals.product_id', '=', 'products.id')
            )
            ->where(function ($q) use ($includeLegacy) {
                $q->where('warehouse_totals.warehouse_stock', '<', 10);
                if ($includeLegacy) {
                    $q->orWhere(function ($legacy) {
                        $legacy->whereNull('warehouse_totals.warehouse_stock')->where('products.stock', '<', 10);
                    });
                }
            })
            ->orderBy('warehouse_totals.warehouse_stock')
            ->take(5)
            ->get(['products.*', DB::raw('COALESCE(warehouse_totals.warehouse_stock, products.stock) as warehouse_stock')])
            ->map(function ($product) {
                return [
                    'name' => $product->title,
                    'stock' => (int) $product->warehouse_stock,
                    'image' => $product->image,
                ];
            });

        // New: Slow Moving Products (no sales in 30 days)
        $thirtyDaysAgo = Carbon::now()->subDays(30);
        // Keep as a subquery: WHERE NOT IN (...) instead of materializing the
        // whole distinct product list into PHP.
        $recentlySoldProductIds = $scopeDetails(TransactionDetail::where('transaction_details.created_at', '>=', $thirtyDaysAgo))
            ->distinct()
            ->select('product_id');

        $slowMovingProducts = Product::query()
            ->joinSub(
                DB::table('product_warehouse')
                    ->select('product_id', DB::raw('SUM(stock) as warehouse_stock'))
                    ->whereIn('warehouse_id', $warehouseIds)
                    ->groupBy('product_id'),
                'warehouse_totals',
                fn ($join) => $join->on('warehouse_totals.product_id', '=', 'products.id')
            )
            ->whereNotIn('products.id', $recentlySoldProductIds)
            ->where('warehouse_totals.warehouse_stock', '>', 0)
            ->take(5)
            ->get(['products.*', 'warehouse_totals.warehouse_stock'])
            ->map(function ($product) {
                return [
                    'name' => $product->title,
                    'stock' => (int) $product->warehouse_stock,
                    'image' => $product->image,
                ];
            });

        $recentTransactions = $scopeTransactions(Transaction::with('cashier:id,name', 'customer:id,name'))
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($transaction) {
                return [
                    'invoice' => $transaction->invoice,
                    'date' => Carbon::parse($transaction->created_at)->format('d M Y'),
                    'date_iso' => $transaction->created_at->toISOString(),
                    'customer' => $transaction->customer?->name ?? '-',
                    'cashier' => $transaction->cashier?->name ?? '-',
                    'total' => (int) $transaction->grand_total,
                ];
            });

        $topCustomers = $scopeTransactions(Transaction::select('customer_id', DB::raw('COUNT(*) as orders'), DB::raw('SUM(grand_total) as total')))
            ->with('customer:id,name')
            ->whereNotNull('customer_id')
            ->groupBy('customer_id')
            ->orderByDesc('total')
            ->take(5)
            ->get()
            ->map(function ($row) {
                return [
                    'name' => $row->customer?->name ?? 'Pelanggan',
                    'orders' => (int) $row->orders,
                    'total' => (int) $row->total,
                ];
            });

        $topLocations = $scopeTransactions(Transaction::join('customers', 'transactions.customer_id', '=', 'customers.id'))
            ->select('customers.village_name', DB::raw('COUNT(*) as orders'))
            ->whereNotNull('customers.village_name')
            ->groupBy('customers.village_name')
            ->orderByDesc('orders')
            ->take(5)
            ->get()
            ->map(function ($row) {
                return [
                    'name' => $row->village_name ?? 'Lainnya',
                    'orders' => (int) $row->orders,
                ];
            });

        $activeShiftModels = CashierShift::query()
            ->with('user:id,name')
            ->open()
            ->whereIn('warehouse_id', $warehouseIds)
            ->latest('opened_at')
            ->take(5)
            ->get();
        $activeShiftSummaries = $cashierShiftService->summariesFor($activeShiftModels);
        $activeShifts = $activeShiftModels
            ->map(function (CashierShift $shift) use ($activeShiftSummaries) {
                $summary = $activeShiftSummaries->get($shift->id, []);

                return [
                    'id' => $shift->id,
                    'opened_at' => optional($shift->opened_at)?->toISOString(),
                    'opening_cash' => (int) $shift->opening_cash,
                    'expected_cash' => $summary['expected_cash'] ?? 0,
                    'transactions_count' => $summary['transactions_count'] ?? 0,
                    'cash_sales_total' => $summary['cash_sales_total'] ?? 0,
                    'user' => [
                        'id' => $shift->user?->id,
                        'name' => $shift->user?->name,
                    ],
                ];
            })
            ->values();

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Index'), [
            'totalCategories' => $totalCategories,
            'totalProducts' => $totalProducts,
            'totalTransactions' => (int) $aggregate->total_transactions,
            'totalCustomers' => $totalCustomers,
            'revenueTrend' => $revenueTrend,
            'totalRevenue' => (int) $aggregate->total_revenue,
            'totalProfit' => (int) $profitAggregate->total_profit,
            'averageOrder' => (int) round((float) ($aggregate->average_order ?? 0)),
            'todayTransactions' => (int) $aggregate->today_transactions,
            'todaySales' => (int) $aggregate->today_sales,
            'todayProfit' => (int) $profitAggregate->today_profit,
            'monthlyTarget' => (int) $monthlyTarget,
            'currentMonthSales' => (int) $aggregate->current_month_sales,
            'topProducts' => $topProducts,
            'lowStockProducts' => $lowStockProducts,
            'slowMovingProducts' => $slowMovingProducts,
            'recentTransactions' => $recentTransactions,
            'topCustomers' => $topCustomers,
            'topLocations' => $topLocations,
            'activeShifts' => $activeShifts,
            'setupChecklist' => [
                'store_profile' => (bool) Setting::get('app_setup_completed'),
                'category' => Category::exists(),
                'product' => Product::exists(),
                'customer' => Customer::exists(),
                'transaction' => Transaction::exists(),
            ],
        ]);
    }
}
