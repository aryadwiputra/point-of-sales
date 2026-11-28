<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Api\V1\Pos\Concerns\HandlesPosCheckout;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\CheckoutRequest;
use App\Http\Traits\ApiResponder;
use App\Services\CashierShiftService;
use App\Services\CheckoutService;
use App\Services\Payments\PaymentGatewayManager;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    use ApiResponder;
    use HandlesPosCheckout;

    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly CheckoutService $checkoutService,
    ) {}

    public function checkout(CheckoutRequest $request, PaymentGatewayManager $paymentGatewayManager): JsonResponse
    {
        return $this->performCheckout($request, $paymentGatewayManager, $request->validated());
    }
}
