<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Category\Api\StoreCategoryRequest;
use App\Http\Requests\Category\Api\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Http\Traits\ApiResponder;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    use ApiResponder;

    /**
     * GET /api/v1/categories
     */
    public function index(Request $request): JsonResponse
    {
        $categories = Category::query()
            ->withCount('products')
            ->when($request->string('search')->toString(), fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->orderBy('name')
            ->paginate($this->perPage());

        return $this->paginated($categories, CategoryResource::collection($categories));
    }

    /**
     * POST /api/v1/categories
     */
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $category = Category::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? '',
            'image' => $validated['image'] ?? '',
        ]);

        return $this->created(new CategoryResource($category), 'Kategori berhasil dibuat');
    }

    /**
     * GET /api/v1/categories/{category}
     */
    public function show(Request $request, Category $category): JsonResponse
    {
        return $this->ok(new CategoryResource($category->loadCount('products')));
    }

    /**
     * PUT/PATCH /api/v1/categories/{category}
     */
    public function update(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        $validated = $request->validated();

        $category->update($validated);

        return $this->ok(new CategoryResource($category), 'Kategori berhasil diperbarui');
    }

    /**
     * DELETE /api/v1/categories/{category}
     */
    public function destroy(Request $request, Category $category): JsonResponse
    {
        $category->delete();

        return $this->noContent();
    }
}
