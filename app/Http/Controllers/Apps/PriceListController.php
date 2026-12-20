<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\PriceList\StorePriceListRequest;
use App\Http\Requests\PriceList\UpdatePriceListItemRequest;
use App\Http\Requests\PriceList\UpdatePriceListRequest;
use App\Models\PriceList;
use App\Models\Product;
use App\Queries\PriceLists\PriceListQuery;
use App\Services\OutletAccessService;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class PriceListController extends Controller
{
    public function __construct(
        protected readonly OutletAccessService $outletAccess,
        protected readonly PriceListQuery $priceListQuery
    ) {}

    public function index()
    {
        $priceLists = $this->priceListQuery->forOutlet($this->outletAccess->activeOutlet(request()));

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/PriceLists'), [
            'priceLists' => $priceLists,
        ]);
    }

    public function show(PriceList $priceList)
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);
        $priceList->load('items.product:id,title,sku,sell_price');

        $products = Product::orderBy('title')->get(['id', 'title', 'sku', 'sell_price']);

        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Settings/PriceListItems'), [
            'priceList' => $priceList,
            'products' => $products,
        ]);
    }

    public function store(StorePriceListRequest $request)
    {
        $validated = $request->validated();

        $validated['is_active'] = true;
        $validated['outlet_id'] = $this->outletAccess->activeOutlet($request)?->id;

        PriceList::create($validated);

        return back()->with('success', 'Price list berhasil dibuat.');
    }

    public function update(UpdatePriceListRequest $request, PriceList $priceList)
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);
        $validated = $request->validated();

        $priceList->update($validated);

        return back()->with('success', 'Price list diperbarui.');
    }

    public function destroy(PriceList $priceList)
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);
        $priceList->delete();

        return back()->with('success', 'Price list dihapus.');
    }

    public function updateItem(UpdatePriceListItemRequest $request, PriceList $priceList)
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);
        $validated = $request->validated();

        $priceList->items()->updateOrCreate(
            ['product_id' => $validated['product_id']],
            ['price' => $validated['price']]
        );

        return back()->with('success', 'Harga produk diperbarui.');
    }

    public function destroyItem(PriceList $priceList, $productId)
    {
        abort_unless($this->priceListQuery->canUse(request()->user(), $priceList), 404);
        $priceList->items()->where('product_id', $productId)->delete();

        return back()->with('success', 'Item dihapus dari price list.');
    }
}
