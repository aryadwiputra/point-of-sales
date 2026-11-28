<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponder;
use App\Queries\StockMutations\StockMutationQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockMutationController extends Controller
{
    use ApiResponder;

    public function __construct(
        protected readonly StockMutationQuery $stockMutationQuery
    ) {}

    /**
     * GET /api/v1/stock-mutations
     * Paginated, filterable stock mutation history.
     */
    public function listMutations(Request $request): JsonResponse
    {
        $filters = [
            'product_id' => $request->input('product_id'),
            'mutation_type' => $request->input('mutation_type'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
            'warehouse_id' => $request->input('warehouse_id'),
        ];

        $stockMutations = $this->stockMutationQuery
            ->paginate($request->user(), $filters, $this->perPage());

        return $this->paginated($stockMutations);
    }
}
