<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StockTransfer\StoreStockTransferRequest;
use App\Http\Traits\ApiResponder;
use App\Models\StockTransfer;
use App\Queries\StockTransfers\StockTransferQuery;
use App\Services\StockTransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockTransferController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly StockTransferService $stockTransferService,
        private readonly StockTransferQuery $stockTransferQuery,
    ) {}

    /**
     * GET /api/v1/stock-transfers
     * Paginated transfer list.
     */
    public function listTransfers(Request $request): JsonResponse
    {
        $transfers = $this->stockTransferQuery
            ->paginate($request->user(), $this->perPage());

        return $this->paginated($transfers);
    }

    /**
     * GET /api/v1/stock-transfers/create
     * Reference data for creating a transfer.
     */
    public function createData(Request $request): JsonResponse
    {
        return $this->ok($this->stockTransferQuery->createData($request->user()));
    }

    /**
     * POST /api/v1/stock-transfers
     * Create a draft stock transfer.
     */
    public function storeTransfer(StoreStockTransferRequest $request): JsonResponse
    {
        $data = $request->validated();

        $transfer = $this->stockTransferService->createDraft($data, $data['items'], $request->user()->id);

        return $this->created($this->stockTransferQuery->transferDetail($transfer), 'Transfer stok berhasil dibuat.');
    }

    /**
     * GET /api/v1/stock-transfers/{stockTransfer}
     * Transfer detail.
     */
    public function showTransfer(Request $request, StockTransfer $stockTransfer): JsonResponse
    {
        $this->stockTransferQuery->ensureCanView($request->user(), $stockTransfer);

        return $this->ok($this->stockTransferQuery->transferDetail($stockTransfer));
    }

    /**
     * POST /api/v1/stock-transfers/{stockTransfer}/send
     * Send the transfer.
     */
    public function sendTransfer(Request $request, StockTransfer $stockTransfer): JsonResponse
    {
        $this->stockTransferQuery->ensureCanSend($request->user(), $stockTransfer);

        $this->stockTransferService->send($stockTransfer, $request->user()->id);

        return $this->ok($this->stockTransferQuery->transferDetail($stockTransfer->fresh()), 'Transfer stok berhasil dikirim.');
    }

    /**
     * POST /api/v1/stock-transfers/{stockTransfer}/receive
     * Receive the transfer.
     */
    public function receiveTransfer(Request $request, StockTransfer $stockTransfer): JsonResponse
    {
        $this->stockTransferQuery->ensureCanReceive($request->user(), $stockTransfer);

        $this->stockTransferService->receive($stockTransfer, $request->user()->id);

        return $this->ok($this->stockTransferQuery->transferDetail($stockTransfer->fresh()), 'Transfer stok berhasil diterima.');
    }

    /**
     * POST /api/v1/stock-transfers/{stockTransfer}/cancel
     * Cancel the transfer.
     */
    public function cancelTransfer(Request $request, StockTransfer $stockTransfer): JsonResponse
    {
        $this->stockTransferQuery->ensureCanCancel($request->user(), $stockTransfer);

        $this->stockTransferService->cancel($stockTransfer, $request->user()->id);

        return $this->ok($this->stockTransferQuery->transferDetail($stockTransfer->fresh()), 'Transfer stok dibatalkan.');
    }
}
