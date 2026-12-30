<?php

namespace App\Queries\Transactions;

use App\Enums\SalesReturnStatus;
use App\Models\BankAccount;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Customer;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\PaymentSetting;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Supplier;
use App\Models\Transaction;
use App\Models\User;
use App\Services\CashierShiftService;
use App\Services\LoyaltyService;
use App\Services\ModifierService;
use App\Services\OutletAccessService;
use App\Services\PricingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Schema;
use Laravolt\Indonesia\Models\City as RegionCity;
use Laravolt\Indonesia\Models\District as RegionDistrict;
use Laravolt\Indonesia\Models\Province as RegionProvince;
use Laravolt\Indonesia\Models\Village as RegionVillage;

class TransactionIndexQuery
{
    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly PricingService $pricingService,
        private readonly LoyaltyService $loyaltyService,
        private readonly ModifierService $modifierService,
        private readonly OutletAccessService $outletAccessService,
    ) {}

    public function posScreenData(User $user): array
    {
        $activeShift = $this->cashierShiftService->getActiveShiftForUser($user->id);
        $activeShift?->load('warehouse.outlet');
        $warehouseId = $activeShift?->warehouse_id;
        $outlet = $activeShift?->warehouse?->outlet;

        $carts = Cart::with(['product', 'modifiers'])
            ->where('cashier_id', $user->id)
            ->active()
            ->latest()
            ->get();

        $initialPricingPreview = $this->loyaltyService->previewCheckout(
            $this->pricingService->previewCart($carts, null, null, $outlet)
        );

        $heldCarts = Cart::with('product:id,title,sell_price,image')
            ->where('cashier_id', $user->id)
            ->held()
            ->get()
            ->groupBy('hold_id')
            ->map(function ($items, $holdId) {
                $first = $items->first();

                return [
                    'hold_id' => $holdId,
                    'label' => $first->hold_label,
                    'held_at' => $first->held_at?->toISOString(),
                    'items_count' => $items->sum('qty'),
                    'total' => $items->sum('price'),
                ];
            })
            ->values();

        // Only the fields the POS actually renders; avoids shipping the entire
        // customer table with addresses/emails/timestamps.
        $customers = Customer::query()
            ->select('id', 'name', 'no_telp', 'member_code', 'is_loyalty_member', 'loyalty_points', 'loyalty_tier')
            ->latest()
            ->get();

        $products = Product::with(['units', 'modifierGroups.modifiers', 'modifierOverrides'])
            ->select('id', 'barcode', 'title', 'image', 'sell_price', 'stock', 'category_id', 'is_composite', 'track_stock')
            ->when($warehouseId, function ($q) use ($warehouseId) {
                $q->where(function ($sub) use ($warehouseId) {
                    $sub->where('track_stock', false)
                        ->orWhereHas('warehouses', fn ($w) => $w->where('product_warehouse.warehouse_id', $warehouseId)
                            ->where('product_warehouse.stock', '>', 0));
                });
            }, function ($q) {
                $q->where(fn ($sub) => $sub->where('track_stock', false)->orWhere('stock', '>', 0));
            })
            ->orderBy('title')
            ->get();
        $pricingBadges = $this->pricingService->previewProducts($products, null, null, $outlet);
        $products = $products->map(function (Product $product) use ($pricingBadges) {
            $pricing = $pricingBadges->get($product->id);
            $attachableGroups = $this->modifierService->attachableGroups($product);

            // Explicit whitelist instead of $product->toArray(): drops unused
            // columns (description, buy_price, timestamps) and relation dumps
            // (modifier_overrides) that bloated the Inertia payload.
            return [
                'id' => (int) $product->id,
                'barcode' => $product->barcode,
                'title' => $product->title,
                'image' => $product->image,
                'sell_price' => (int) $product->sell_price,
                'stock' => (int) $product->stock,
                'category_id' => (int) $product->category_id,
                'is_composite' => (bool) $product->is_composite,
                'track_stock' => (bool) $product->track_stock,
                'units' => $product->units->map(fn ($u) => [
                    'unit_id' => $u->id,
                    'code' => $u->code,
                    'is_base' => (bool) $u->pivot->is_base,
                    'conversion_factor' => (float) $u->pivot->conversion_factor,
                    'sell_price' => (int) $u->pivot->sell_price,
                    'barcode' => $u->pivot->barcode,
                ]),
                'pricing_badge' => $pricing && ! empty($pricing['pricing_rule']) ? [
                    'label' => $pricing['pricing_rule']['label'],
                    'promo_price' => $pricing['pricing_rule']['price_context']
                        ? $pricing['effective_unit_price']
                        : null,
                    'base_price' => $pricing['base_unit_price'],
                    'kind' => $pricing['pricing_rule']['kind'],
                ] : null,
                'has_modifiers' => $attachableGroups->isNotEmpty(),
                'modifier_groups' => $attachableGroups->map(fn ($group) => [
                    'id' => $group->id,
                    'name' => $group->name,
                    'selection_type' => $group->selection_type,
                    'min_select' => (int) $group->min_select,
                    'max_select' => $group->max_select !== null ? (int) $group->max_select : null,
                    'options' => $group->modifiers->map(fn ($modifier) => [
                        'id' => $modifier->id,
                        'name' => $modifier->name,
                        'price_delta' => (int) $modifier->effective_price_delta,
                        'is_default' => (bool) $modifier->is_default,
                    ])->values(),
                ])->values(),
            ];
        });

        $categories = Category::select('id', 'name', 'image')
            ->orderBy('name')
            ->get();

        $paymentSetting = PaymentSetting::forOutlet($outlet);

        $carts_total = 0;
        foreach ($carts as $cart) {
            $carts_total += $cart->price;
        }

        $defaultGateway = $paymentSetting?->default_gateway ?? 'cash';
        if (
            $defaultGateway !== 'cash'
            && (! $paymentSetting || ! $paymentSetting->isGatewayReady($defaultGateway))
        ) {
            $defaultGateway = 'cash';
        }

        $bankAccounts = BankAccount::active()->forOutlet($outlet)->ordered()->get();

        $dineEnabled = Setting::getBool('dine_in_enabled', true);
        $dineTables = $dineEnabled
            ? DiningTable::with('area')->active()->orderBy('name')->get()
            : collect();
        $dineSessions = $dineEnabled
            ? DineSession::with(['bills:id,dine_session_id,sequence,status,grand_total'])
                ->where('status', DineSession::STATUS_OPEN)
                ->get()
            : collect();

        return [
            'carts' => $carts,
            'carts_total' => $carts_total,
            'heldCarts' => $heldCarts,
            'customers' => $customers,
            'products' => $products,
            'categories' => $categories,
            'initialPricingPreview' => $initialPricingPreview,
            'paymentGateways' => $paymentSetting?->enabledGateways($outlet) ?? [],
            'defaultPaymentGateway' => $defaultGateway,
            'bankAccounts' => $bankAccounts,
            'warehouses' => $this->outletAccessService->salesWarehousesFor($user)->values(),
            'shiftSummary' => $this->cashierShiftService->summarizeForDisplay($activeShift),
            'loyaltyTierOptions' => $this->loyaltyService->tierOptions(),
            'dineTables' => $dineTables,
            'dineSessions' => $dineSessions,
            'offlineMasterData' => $this->offlineMasterData(),
        ];
    }

    /**
     * Master data the POS caches for offline use (Phase B). Members are
     * customers flagged as loyalty members; regions are flattened to
     * `{ code, name, level, parent_code }` so a form can cascade without
     * extra requests while offline.
     */
    private function offlineMasterData(): array
    {
        $members = Customer::query()
            ->where('is_loyalty_member', true)
            ->select('id', 'name', 'no_telp', 'member_code', 'loyalty_tier', 'loyalty_points')
            ->orderBy('name')
            ->get();

        $suppliers = Supplier::query()
            ->select('id', 'name', 'phone', 'email', 'address')
            ->orderBy('name')
            ->get();

        return [
            'members' => $members,
            'suppliers' => $suppliers,
        ];
    }

    /**
     * Full region tree flattened to `{ code, name, level, parent_code }` for
     * one-time offline caching (fetched once, ~84k rows, too heavy to ship in
     * every Inertia payload). Kept on the query object so RegionController and
     * the POS bootstrap share one shape.
     */
    public function allRegions(): array
    {
        return RegionProvince::query()
            ->select('code', 'name')
            ->orderBy('name')
            ->get()
            ->map(fn ($province) => [
                'code' => (string) $province->code,
                'name' => $province->name,
                'level' => 'province',
                'parent_code' => null,
            ])
            ->concat(
                RegionCity::query()
                    ->select('code', 'name', 'province_code')
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($city) => [
                        'code' => (string) $city->code,
                        'name' => $city->name,
                        'level' => 'city',
                        'parent_code' => (string) $city->province_code,
                    ])
            )
            ->concat(
                RegionDistrict::query()
                    ->select('code', 'name', 'city_code')
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($district) => [
                        'code' => (string) $district->code,
                        'name' => $district->name,
                        'level' => 'district',
                        'parent_code' => (string) $district->city_code,
                    ])
            )
            ->concat(
                RegionVillage::query()
                    ->select('code', 'name', 'district_code')
                    ->orderBy('name')
                    ->get()
                    ->map(fn ($village) => [
                        'code' => (string) $village->code,
                        'name' => $village->name,
                        'level' => 'village',
                        'parent_code' => (string) $village->district_code,
                    ])
            )
            ->values()
            ->all();
    }

    public function history(User $user, array $filters, int $perPage): array
    {
        $salesReturnTablesReady = Schema::hasTable('sales_returns') && Schema::hasTable('sales_return_items');

        $transactions = $this->paginate($user, $filters, $perPage, $salesReturnTablesReady);

        $transactions->through(function (Transaction $transaction) use ($salesReturnTablesReady) {
            $canCreateSalesReturn = false;

            if ($salesReturnTablesReady) {
                $allReturned = true;

                foreach ($transaction->details as $detail) {
                    $returnedQty = (int) $detail->salesReturnItems
                        ->filter(fn ($item) => $item->salesReturn?->status === SalesReturnStatus::Completed)
                        ->sum('qty_return');

                    if ($returnedQty < (int) $detail->qty) {
                        $allReturned = false;
                        break;
                    }
                }

                $canCreateSalesReturn = $transaction->details->isNotEmpty() && ! $allReturned;
            }

            return [
                ...$transaction->toArray(),
                'can_create_sales_return' => $canCreateSalesReturn,
            ];
        });

        return [
            'transactions' => $transactions,
            'filters' => $filters,
            'salesReturnFeatureReady' => $salesReturnTablesReady,
            'warehouses' => $this->outletAccessService->warehousesFor($user),
        ];
    }

    public function paginate(User $user, array $filters, int $perPage, bool $includeSalesReturnContext = false): LengthAwarePaginator
    {
        $query = Transaction::query()
            ->with([
                'cashier:id,name',
                'warehouse:id,code,name',
                'cashierShift:id,opened_at,status',
                'customer:id,name',
                'receivable',
            ])
            ->withSum('details as total_items', 'qty')
            ->withSum('profits as total_profit', 'total')
            ->orderByDesc('created_at');

        $warehouseIds = $this->outletAccessService->warehousesFor($user)->pluck('id');
        $query->where(function (Builder $builder) use ($warehouseIds) {
            $builder->whereIn('warehouse_id', $warehouseIds);

            if (Outlet::active()->count() <= 1) {
                $builder->orWhereNull('warehouse_id');
            }
        });

        if ($includeSalesReturnContext) {
            $query->with('details.salesReturnItems.salesReturn:id,status');
        }

        $query->forCashier($user->isSuperAdmin() ? null : $user->id);

        $query
            ->when($filters['invoice'] ?? null, function (Builder $builder, $invoice) {
                $builder->where('invoice', 'like', '%'.$invoice.'%');
            })
            ->createdBetween($filters['start_date'] ?? null, $filters['end_date'] ?? null)
            ->forWarehouse($filters['warehouse_id'] ?? null);

        $query->when($filters['source'] ?? null, function (Builder $builder, $source) {
            $builder->where('source', $source);
        });

        return $query->paginate($perPage)->withQueryString();
    }

    public function findByInvoice(string $invoice, array $relations = []): ?Transaction
    {
        return Transaction::with($relations)
            ->where('invoice', $invoice)
            ->first();
    }
}
