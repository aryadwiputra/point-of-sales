<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Http\Requests\Category\StoreCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;
use App\Models\Category;
use App\Services\AuditLogService;
use App\Support\Appearance\Appearance;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class CategoryController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLogService,
    ) {}

    private function auditPayload(Category $category): array
    {
        return $this->auditLogService->only($category->toArray(), ['name', 'description', 'is_active']);
    }

    /**
     * Display a listing of the resource.
     *
     * @return Response
     */
    public function index()
    {
        // get categories
        $categories = Category::when(request()->search, function ($categories) {
            $categories = $categories->where('name', 'like', '%'.request()->search.'%');
        })->latest()->paginate($this->perPage())->withQueryString();

        // return inertia
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Categories/Index'), [
            'categories' => $categories,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     *
     * @return Response
     */
    public function create()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Categories/Create'));
    }

    /**
     * Store a newly created resource in storage.
     *
     * @return Response
     */
    public function store(StoreCategoryRequest $request)
    {
        // upload image
        $image = $request->file('image');
        $image?->storeAs('public/category', $image->hashName());

        // create category
        $category = Category::create([
            'image' => $image?->hashName(),
            'name' => $request->name,
            'description' => $request->description,
        ]);

        $this->auditLogService->log(
            event: 'category.created',
            module: 'categories',
            auditable: $category,
            description: 'Kategori baru dibuat.',
            after: $this->auditPayload($category->fresh()),
        );

        // redirect
        return to_route('categories.index');
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param  int  $id
     * @return Response
     */
    public function edit(Category $category)
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Categories/Edit'), [
            'category' => $category,
        ]);
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  int  $id
     * @return Response
     */
    public function update(UpdateCategoryRequest $request, Category $category)
    {
        $before = $this->auditPayload($category);

        // check image update
        if ($request->file('image')) {

            // remove old image
            Storage::disk('local')->delete('public/category/'.basename($category->image));

            // upload new image
            $image = $request->file('image');
            $image->storeAs('public/category', $image->hashName());

            // update category with new image
            $category->update([
                'image' => $image->hashName(),
                'name' => $request->name,
                'description' => $request->description,
            ]);
        }

        // update category without image
        $category->update([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        $this->auditLogService->log(
            event: 'category.updated',
            module: 'categories',
            auditable: $category,
            description: 'Data kategori diperbarui.',
            before: $before,
            after: $this->auditPayload($category->fresh()),
        );

        // redirect
        return to_route('categories.index');
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  int  $id
     * @return Response
     */
    public function destroy($id)
    {
        // find by ID
        $category = Category::findOrFail($id);

        // remove image
        Storage::disk('local')->delete('public/category/'.basename($category->image));

        $before = $this->auditPayload($category);

        // delete
        $category->delete();

        $this->auditLogService->log(
            event: 'category.deleted',
            module: 'categories',
            auditable: $category,
            description: 'Kategori dihapus.',
            before: $before,
        );

        // redirect
        return to_route('categories.index');
    }
}
