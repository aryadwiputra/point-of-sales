<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Product\Api\StoreProductRequest;
use App\Http\Requests\Product\Api\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Http\Traits\ApiResponder;
use App\Models\Product;
use App\Models\Warehouse;
use App\Services\OutletAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly OutletAccessService $outletAccessService
    ) {}

    /**
     * GET /api/v1/products
     * List products with optional search, category filter, pagination (per_page).
     */
    public function index(Request $request): JsonResponse
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $products = Product::query()
            ->with([
                'category',
                'warehouses' => fn ($query) => $query->whereIn('warehouses.id', $warehouseIds),
            ])
            ->when($request->string('search')->toString(), function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('title', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when($request->integer('category_id'), function ($q, $categoryId) {
                $q->where('category_id', $categoryId);
            })
            ->latest()
            ->paginate($this->perPage());

        return $this->paginated($products, ProductResource::collection($products));
    }

    /**
     * POST /api/v1/products
     */
    public function store(StoreProductRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $product = Product::create([
            ...$validated,
            'image' => $validated['image'] ?? '',
            'description' => $validated['description'] ?? '',
            'stock' => $validated['stock'] ?? 0,
            'min_stock' => $validated['min_stock'] ?? 0,
            'max_stock' => $validated['max_stock'] ?? 0,
            'tax_type' => $validated['tax_type'] ?? 'exclusive',
            'tax_rate' => $validated['tax_rate'] ?? 0,
            'is_composite' => $validated['is_composite'] ?? false,
        ]);

        // Attach to default warehouse (or first) if none given
        $warehouseId = $request->integer('warehouse_id');
        if ($warehouseId) {
            $warehouse = Warehouse::findOrFail($warehouseId);
            abort_unless($this->outletAccessService->canUseWarehouse($request->user(), $warehouse), 403);
            $product->warehouses()->syncWithoutDetaching([
                $warehouseId => ['stock' => $validated['stock'] ?? 0],
            ]);
        } else {
            $default = Warehouse::active()->orderBy('code')->first();
            if ($default && ! $this->outletAccessService->canUseWarehouse($request->user(), $default)) {
                $default = $this->outletAccessService->warehousesFor($request->user())->first();
            }
            if ($default) {
                $product->warehouses()->syncWithoutDetaching([
                    $default->id => ['stock' => $validated['stock'] ?? 0],
                ]);
            }
        }

        return $this->created(new ProductResource($product->load('category')), 'Produk berhasil dibuat');
    }

    /**
     * GET /api/v1/products/{product}
     */
    public function show(Request $request, Product $product): JsonResponse
    {
        $warehouseIds = $this->outletAccessService->warehousesFor($request->user())->pluck('id');
        $product->load([
            'category',
            'warehouses' => fn ($query) => $query->whereIn('warehouses.id', $warehouseIds),
        ]);

        return $this->ok(new ProductResource($product));
    }

    /**
     * PUT/PATCH /api/v1/products/{product}
     */
    public function update(UpdateProductRequest $request, Product $product): JsonResponse
    {
        $validated = $request->validated();

        $product->update($validated);

        return $this->ok(new ProductResource($product->load('category')), 'Produk berhasil diperbarui');
    }

    /**
     * DELETE /api/v1/products/{product}
     */
    public function destroy(Request $request, Product $product): JsonResponse
    {
        $product->delete();

        return $this->noContent();
    }
}
