<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\PriceList\StorePriceListRequest;
use App\Http\Requests\PriceList\UpdatePriceListItemRequest;
use App\Http\Requests\PriceList\UpdatePriceListRequest;
use App\Http\Traits\ApiResponder;
use App\Models\PriceList;
use App\Models\Product;
use App\Queries\PriceLists\PriceListQuery;
use App\Services\OutletAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PriceListController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly OutletAccessService $outletAccess,
        private readonly PriceListQuery $priceListQuery,
    ) {}

    /**
     * GET /api/v1/settings/price-lists
     */
    public function listPriceLists(Request $request): JsonResponse
    {
        $priceLists = $this->priceListQuery->forOutlet($this->outletAccess->activeOutlet($request));

        return $this->ok($priceLists);
    }

    /**
     * GET /api/v1/settings/price-lists/{priceList}
     */
    public function showPriceList(Request $request, PriceList $priceList): JsonResponse
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);

        $priceList->load('items.product:id,title,sku,sell_price');

        $products = Product::orderBy('title')->get(['id', 'title', 'sku', 'sell_price']);

        return $this->ok([
            'price_list' => $priceList,
            'products' => $products,
        ]);
    }

    /**
     * POST /api/v1/settings/price-lists
     */
    public function storePriceList(StorePriceListRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $priceList = PriceList::create([
            ...$validated,
            'is_active' => true,
            'outlet_id' => $this->outletAccess->activeOutlet($request)?->id,
        ]);

        return $this->created($priceList);
    }

    /**
     * PUT /api/v1/settings/price-lists/{priceList}
     */
    public function updatePriceList(UpdatePriceListRequest $request, PriceList $priceList): JsonResponse
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);

        $validated = $request->validated();

        $priceList->update($validated);

        return $this->ok($priceList->fresh());
    }

    /**
     * DELETE /api/v1/settings/price-lists/{priceList}
     */
    public function destroyPriceList(PriceList $priceList): JsonResponse
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);

        $priceList->delete();

        return $this->noContent();
    }

    /**
     * PUT /api/v1/settings/price-lists/{priceList}/items
     */
    public function updatePriceListItem(UpdatePriceListItemRequest $request, PriceList $priceList): JsonResponse
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);

        $validated = $request->validated();

        $priceList->items()->updateOrCreate(
            ['product_id' => $validated['product_id']],
            ['price' => $validated['price']],
        );

        return $this->ok($priceList->fresh()->load('items.product:id,title,sku,sell_price'));
    }

    /**
     * DELETE /api/v1/settings/price-lists/{priceList}/items/{productId}
     */
    public function destroyItem(PriceList $priceList, $productId): JsonResponse
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);

        $priceList->items()->where('product_id', $productId)->delete();

        return $this->noContent();
    }
}
