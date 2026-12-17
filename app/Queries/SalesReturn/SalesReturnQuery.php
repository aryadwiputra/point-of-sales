<?php

namespace App\Queries\SalesReturn;

use App\Enums\SalesReturnStatus;
use App\Models\Product;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Gate;

class SalesReturnQuery
{
    public function paginate(User $user, array $filters, int $perPage = 10): LengthAwarePaginator
    {
        return SalesReturn::query()
            ->with(['transaction:id,invoice,payment_method,payment_status', 'customer:id,name', 'cashier:id,name'])
            ->when(! $user->isSuperAdmin(), function (Builder $query) use ($user) {
                $query->whereHas('transaction', function (Builder $builder) use ($user) {
                    $builder->where('cashier_id', $user->id);
                });
            })
            ->when($filters['code'] ?? null, fn (Builder $query, $code) => $query->where('code', 'like', '%'.$code.'%'))
            ->when($filters['invoice'] ?? null, function (Builder $query, $invoice) {
                $query->whereHas('transaction', fn (Builder $builder) => $builder->where('invoice', 'like', '%'.$invoice.'%'));
            })
            ->when($filters['date_from'] ?? null, fn (Builder $query, $date) => $query->whereDate('created_at', '>=', $date))
            ->when($filters['date_to'] ?? null, fn (Builder $query, $date) => $query->whereDate('created_at', '<=', $date))
            ->when($filters['return_type'] ?? null, fn (Builder $query, $returnType) => $query->where('return_type', $returnType))
            ->withCount('items')
            ->latest()
            ->paginate($perPage);
    }

    public function resolveAccessibleTransaction(User $user, int $transactionId): Transaction
    {
        $transaction = Transaction::query()
            ->with([
                'cashier:id,name',
                'customer:id,name',
                'receivable',
                'details.product:id,title,barcode,sku,buy_price',
                'details.salesReturnItems.salesReturn:id,status',
            ])
            ->when(! $user->isSuperAdmin(), fn (Builder $query) => $query->where('cashier_id', $user->id))
            ->findOrFail($transactionId);

        abort_unless(
            Gate::forUser($user)->allows('create', [SalesReturn::class, $transaction]),
            404
        );

        return $transaction;
    }

    public function resolveAccessibleSalesReturn(User $user, int $salesReturnId): SalesReturn
    {
        $salesReturn = SalesReturn::query()
            ->with([
                'customer:id,name',
                'cashier:id,name',
                'transaction.cashier:id,name',
                'transaction.customer:id,name',
                'transaction.receivable',
                'transaction.details.product:id,title,barcode,sku,buy_price',
                'transaction.details.salesReturnItems.salesReturn:id,status',
                'items.product:id,title,barcode,sku,buy_price',
                'items.transactionDetail:id,transaction_id,product_id,qty,price',
            ])
            ->when(! $user->isSuperAdmin(), function (Builder $query) use ($user) {
                $query->whereHas('transaction', fn (Builder $builder) => $builder->where('cashier_id', $user->id));
            })
            ->findOrFail($salesReturnId);

        abort_unless(
            Gate::forUser($user)->allows('view', $salesReturn),
            404
        );

        return $salesReturn;
    }

    public function transformTransactionForEditor(Transaction $transaction, ?SalesReturn $salesReturn = null): array
    {
        $draftItems = collect($salesReturn?->items ?? [])
            ->keyBy('transaction_detail_id');

        $exchangeProducts = Product::query()
            ->where('is_active', true)
            ->orderBy('title')
            ->get(['id', 'title', 'barcode', 'sell_price'])
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'title' => $product->title,
                'barcode' => $product->barcode,
                'sell_price' => (int) $product->sell_price,
            ])
            ->values();

        return [
            'id' => $transaction->id,
            'invoice' => $transaction->invoice,
            'exchange_products' => $exchangeProducts,
            'created_at' => $transaction->getRawOriginal('created_at')
                ? Carbon::parse($transaction->getRawOriginal('created_at'))->toISOString()
                : null,
            'cashier' => $transaction->cashier ? [
                'id' => $transaction->cashier->id,
                'name' => $transaction->cashier->name,
            ] : null,
            'customer' => $transaction->customer ? [
                'id' => $transaction->customer->id,
                'name' => $transaction->customer->name,
            ] : null,
            'grand_total' => (int) $transaction->grand_total,
            'payment_method' => $transaction->payment_method,
            'payment_status' => $transaction->payment_status?->value,
            'receivable' => $transaction->receivable ? [
                'id' => $transaction->receivable->id,
                'total' => (int) $transaction->receivable->total,
                'paid' => (int) $transaction->receivable->paid,
                'status' => $transaction->receivable->status?->value,
                'remaining' => (int) $transaction->receivable->remaining,
            ] : null,
            'details' => $transaction->details->map(function (TransactionDetail $detail) use ($draftItems) {
                $completedReturnedQty = (int) $detail->salesReturnItems
                    ->filter(fn (SalesReturnItem $item) => $item->salesReturn?->status === SalesReturnStatus::Completed)
                    ->sum('qty_return');

                $draftItem = $draftItems->get($detail->id);
                $qtySold = (int) $detail->qty;

                return [
                    'id' => $detail->id,
                    'product_id' => $detail->product_id,
                    'product' => $detail->product ? [
                        'id' => $detail->product->id,
                        'title' => $detail->product->title,
                        'barcode' => $detail->product->barcode,
                        'sku' => $detail->product->sku,
                    ] : null,
                    'qty' => $qtySold,
                    'price' => (int) $detail->price,
                    'returned_completed_qty' => $completedReturnedQty,
                    'remaining_returnable_qty' => max(0, $qtySold - $completedReturnedQty),
                    'draft_item' => $draftItem ? [
                        'qty_return' => (int) $draftItem->qty_return,
                        'return_reason' => $draftItem->return_reason,
                        'restock_to_inventory' => (bool) $draftItem->restock_to_inventory,
                        'subtotal' => (int) $draftItem->subtotal,
                        'exchange_product_id' => $draftItem->exchange_product_id ? (int) $draftItem->exchange_product_id : null,
                        'exchange_qty' => (int) ($draftItem->exchange_qty ?? 0),
                        'exchange_unit_price' => $draftItem->exchange_unit_price !== null ? (int) $draftItem->exchange_unit_price : null,
                    ] : null,
                ];
            })->values(),
        ];
    }

    public function transformSalesReturn(SalesReturn $salesReturn): array
    {
        return [
            'id' => $salesReturn->id,
            'code' => $salesReturn->code,
            'status' => $salesReturn->status?->value,
            'return_type' => $salesReturn->return_type?->value,
            'refund_amount' => (int) $salesReturn->refund_amount,
            'credited_amount' => (int) $salesReturn->credited_amount,
            'total_return_amount' => (int) $salesReturn->total_return_amount,
            'notes' => $salesReturn->notes,
            'created_at' => optional($salesReturn->created_at)?->toISOString(),
            'completed_at' => optional($salesReturn->completed_at)?->toISOString(),
            'cashier' => $salesReturn->cashier ? [
                'id' => $salesReturn->cashier->id,
                'name' => $salesReturn->cashier->name,
            ] : null,
            'customer' => $salesReturn->customer ? [
                'id' => $salesReturn->customer->id,
                'name' => $salesReturn->customer->name,
            ] : null,
            'transaction' => [
                'id' => $salesReturn->transaction?->id,
                'invoice' => $salesReturn->transaction?->invoice,
            ],
            'items' => $salesReturn->items->map(function (SalesReturnItem $item) {
                return [
                    'id' => $item->id,
                    'transaction_detail_id' => $item->transaction_detail_id,
                    'product' => $item->product ? [
                        'id' => $item->product->id,
                        'title' => $item->product->title,
                        'barcode' => $item->product->barcode,
                        'sku' => $item->product->sku,
                    ] : null,
                    'qty_sold' => (int) $item->qty_sold,
                    'qty_returned_before' => (int) $item->qty_returned_before,
                    'qty_return' => (int) $item->qty_return,
                    'unit_price' => (int) $item->unit_price,
                    'subtotal' => (int) $item->subtotal,
                    'return_reason' => $item->return_reason,
                    'restock_to_inventory' => (bool) $item->restock_to_inventory,
                    'exchange_product' => $item->exchangeProduct ? [
                        'id' => $item->exchangeProduct->id,
                        'title' => $item->exchangeProduct->title,
                        'sell_price' => (int) $item->exchangeProduct->sell_price,
                    ] : null,
                    'exchange_qty' => (int) ($item->exchange_qty ?? 0),
                    'exchange_unit_price' => $item->exchange_unit_price !== null ? (int) $item->exchange_unit_price : null,
                ];
            })->values(),
        ];
    }

    public function transactionHasReturnableItems(Transaction $transaction): bool
    {
        return $transaction->details->contains(function (TransactionDetail $detail) {
            $completedReturnedQty = (int) $detail->salesReturnItems
                ->filter(fn (SalesReturnItem $item) => $item->salesReturn?->status === SalesReturnStatus::Completed)
                ->sum('qty_return');

            return $completedReturnedQty < (int) $detail->qty;
        });
    }
}
