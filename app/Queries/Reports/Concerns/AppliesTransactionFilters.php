<?php

namespace App\Queries\Reports\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

trait AppliesTransactionFilters
{
    protected function applyTransactionFilters(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['cashier_id'] ?? null, fn (Builder $q, $cashierId) => $q->where('transactions.cashier_id', $cashierId))
            ->when($filters['customer_id'] ?? null, fn (Builder $q, $customerId) => $q->where('transactions.customer_id', $customerId))
            ->when($filters['start_date'] ?? null, fn (Builder $q, $startDate) => $q->whereDate('transactions.created_at', '>=', $startDate))
            ->when($filters['end_date'] ?? null, fn (Builder $q, $endDate) => $q->whereDate('transactions.created_at', '<=', $endDate))
            ->when($filters['category_id'] ?? null, function (Builder $q, $categoryId) {
                $q->whereHas('details.product', fn (Builder $productQuery) => $productQuery->where('category_id', $categoryId));
            })
            ->where(function ($q) use ($filters) {
                $q->whereIn('transactions.warehouse_id', $filters['warehouse_ids']);
                if ($filters['include_legacy']) {
                    $q->orWhereNull('transactions.warehouse_id');
                }
            });
    }

    protected function warehouseStockSubquery($warehouseIds)
    {
        return DB::table('product_warehouse')
            ->select('product_id', DB::raw('SUM(stock) as current_stock'))
            ->whereIn('warehouse_id', $warehouseIds)
            ->groupBy('product_id');
    }

    protected function detailMetricsQuery(array $filters)
    {
        return DB::table('transaction_details as td')
            ->join('transactions as t', 't.id', '=', 'td.transaction_id')
            ->join('products as p', 'p.id', '=', 'td.product_id')
            ->leftJoin('categories as c', 'c.id', '=', 'p.category_id')
            ->when($filters['cashier_id'] ?? null, fn ($q, $cashierId) => $q->where('t.cashier_id', $cashierId))
            ->when($filters['customer_id'] ?? null, fn ($q, $customerId) => $q->where('t.customer_id', $customerId))
            ->when($filters['start_date'] ?? null, fn ($q, $startDate) => $q->whereDate('t.created_at', '>=', $startDate))
            ->when($filters['end_date'] ?? null, fn ($q, $endDate) => $q->whereDate('t.created_at', '<=', $endDate))
            ->when($filters['category_id'] ?? null, fn ($q, $categoryId) => $q->where('p.category_id', $categoryId))
            ->where(function ($q) use ($filters) {
                $q->whereIn('t.warehouse_id', $filters['warehouse_ids']);
                if ($filters['include_legacy']) {
                    $q->orWhereNull('t.warehouse_id');
                }
            });
    }
}
