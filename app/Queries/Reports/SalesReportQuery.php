<?php

namespace App\Queries\Reports;

use App\Models\Profit;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use Illuminate\Support\Collection;

class SalesReportQuery
{
    public function reportData(array $filters, Collection $warehouseIds): array
    {
        $baseListQuery = $this->applyFilters(
            Transaction::query()
                ->with(['cashier:id,name', 'customer:id,name', 'warehouse:id,code,name'])
                ->withSum('details as total_items', 'qty')
                ->withSum('profits as total_profit', 'total'),
            $filters,
            $warehouseIds
        )->orderByDesc('created_at');

        $transactions = (clone $baseListQuery)
            ->paginate(10)
            ->withQueryString();

        $aggregateQuery = $this->applyFilters(Transaction::query(), $filters, $warehouseIds);

        $totals = (clone $aggregateQuery)
            ->selectRaw('
                COUNT(*) as orders_count,
                COALESCE(SUM(grand_total), 0) as revenue_total,
                COALESCE(SUM(discount), 0) as discount_total
            ')
            ->first();

        $itemsSold = TransactionDetail::whereIn('transaction_id', (clone $aggregateQuery)->select('id'))->sum('qty');

        $profitTotal = Profit::whereIn('transaction_id', (clone $aggregateQuery)->select('id'))->sum('total');

        return [
            'transactions' => $transactions,
            'summary' => [
                'orders_count' => (int) ($totals->orders_count ?? 0),
                'revenue_total' => (int) ($totals->revenue_total ?? 0),
                'discount_total' => (int) ($totals->discount_total ?? 0),
                'items_sold' => (int) $itemsSold,
                'profit_total' => (int) $profitTotal,
                'average_order' => ($totals->orders_count ?? 0) > 0
                    ? (int) round($totals->revenue_total / $totals->orders_count)
                    : 0,
            ],
        ];
    }

    protected function applyFilters($query, array $filters, Collection $warehouseIds)
    {
        return $query->when($warehouseIds !== null, fn ($q) => $q->whereIn('warehouse_id', $warehouseIds))
            ->when($filters['invoice'] ?? null, fn ($q, $invoice) => $q->where('invoice', 'like', '%'.$invoice.'%'))
            ->when($filters['cashier_id'] ?? null, fn ($q, $cashier) => $q->where('cashier_id', $cashier))
            ->when($filters['customer_id'] ?? null, fn ($q, $customer) => $q->where('customer_id', $customer))
            ->createdBetween($filters['start_date'] ?? null, $filters['end_date'] ?? null)
            ->forWarehouse($filters['warehouse_id'] ?? null);
    }
}
