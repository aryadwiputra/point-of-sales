<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Outlet;
use App\Models\PriceList;
use App\Models\Product;

class PriceListService
{
    /**
     * Request-scoped memoization: the pricing engine resolves the applicable
     * price list (and its item rows) once per request instead of once per
     * product, which is the POS catalog N+1 hot spot. Data cannot change
     * mid-request, so caching is safe and behaviour-identical.
     *
     * @var array<string, ?PriceList>
     */
    private array $applicableListCache = [];

    /** @var array<int, array<int, int>> price_list_id => [product_id => price] */
    private array $itemsCache = [];

    public function getApplicablePriceList(?Customer $customer, ?Outlet $outlet = null): ?PriceList
    {
        $key = ($customer?->id ?? 'anon').'|'.($outlet?->id ?? 'any');

        if (! array_key_exists($key, $this->applicableListCache)) {
            $this->applicableListCache[$key] = $this->resolveApplicablePriceList($customer, $outlet);
        }

        return $this->applicableListCache[$key];
    }

    private function resolveApplicablePriceList(?Customer $customer, ?Outlet $outlet = null): ?PriceList
    {
        $lists = PriceList::active()
            ->where(function ($query) use ($outlet) {
                $query->whereNull('outlet_id');
                if ($outlet) {
                    $query->orWhere('outlet_id', $outlet->id);
                }
            })
            ->orderByDesc('outlet_id')->orderByDesc('priority')->get();

        foreach ($lists as $list) {
            if ($list->customer_scope === 'all') {
                return $list;
            }
            if ($list->customer_scope === 'walk_in') {
                return $list;
            }
            if ($list->customer_scope === 'registered' && $customer) {
                return $list;
            }
            if ($list->customer_scope === 'member' && $customer?->is_loyalty_member) {
                return $list;
            }
            if ($list->customer_scope === 'segment' && $customer && $list->customer_segment_id) {
                if ($customer->segments()->where('customer_segment_id', $list->customer_segment_id)->exists()) {
                    return $list;
                }
            }
        }

        return null;
    }

    public function getProductPrice(PriceList $priceList, int $productId): ?int
    {
        if (! array_key_exists($priceList->id, $this->itemsCache)) {
            $this->itemsCache[$priceList->id] = $priceList->items()
                ->pluck('price', 'product_id')
                ->map(fn ($price) => (int) $price)
                ->all();
        }

        return $this->itemsCache[$priceList->id][$productId] ?? null;
    }

    public function getBasePrice(Product $product, ?Customer $customer, ?Outlet $outlet = null): int
    {
        if ($product->is_composite) {
            $components = $product->relationLoaded('components')
                ? $product->components
                : $product->components()->get();

            return (int) $components->sum(
                fn ($c) => (int) $c->sell_price * (float) $c->pivot->qty
            );
        }

        $priceList = $this->getApplicablePriceList($customer, $outlet);
        if (! $priceList) {
            return (int) $product->sell_price;
        }

        return (int) ($this->getProductPrice($priceList, $product->id) ?? $product->sell_price);
    }
}
