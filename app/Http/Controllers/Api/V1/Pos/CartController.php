<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\AddToCartRequest;
use App\Http\Requests\Pos\HoldCartRequest;
use App\Http\Requests\Pos\UpdateCartRequest;
use App\Http\Resources\CartResource;
use App\Http\Traits\ApiResponder;
use App\Models\Cart;
use App\Models\Customer;
use App\Models\Product;
use App\Services\CashierShiftService;
use App\Services\LoyaltyService;
use App\Services\ModifierService;
use App\Services\PricingService;
use App\Services\UnitConversionService;
use App\Support\CartLineSignature;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CartController extends Controller
{
    use ApiResponder;

    public function __construct(
        private readonly CashierShiftService $cashierShiftService,
        private readonly PricingService $pricingService,
        private readonly LoyaltyService $loyaltyService,
        private readonly UnitConversionService $unitConversionService,
        private readonly ModifierService $modifierService,
    ) {}

    public function cart(Request $request): JsonResponse
    {
        $carts = Cart::with('product', 'unit', 'modifiers')
            ->where('cashier_id', $request->user()->id)
            ->active()
            ->latest()
            ->get();

        $customer = $request->integer('customer_id')
            ? Customer::find($request->integer('customer_id'))
            : null;

        $activeShift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);
        $activeShift?->loadMissing('warehouse.outlet');
        $outlet = $activeShift?->warehouse?->outlet;
        $preview = $this->pricingService->previewCart($carts, $customer, null, $outlet);
        $checkout = $this->loyaltyService->previewCheckout($preview, $customer, [
            'manual_discount' => (int) $request->integer('discount', 0),
            'shipping_cost' => (int) $request->integer('shipping_cost', 0),
            'redeem_points' => (int) $request->integer('redeem_points', 0),
        ], null, $outlet);

        return $this->ok([
            'items' => CartResource::collection($carts),
            'summary' => [
                'subtotal' => (float) data_get($checkout, 'summary.subtotal', 0),
                'subtotal_after_promo' => (float) data_get($checkout, 'summary.subtotal_after_promo', 0),
                'discount_total' => (float) data_get($checkout, 'summary.discount_total', 0),
                'voucher_discount' => (float) data_get($checkout, 'summary.voucher_discount_total', 0),
                'loyalty_discount' => (float) data_get($checkout, 'summary.loyalty_discount_total', 0),
                'manual_discount' => (float) data_get($checkout, 'summary.manual_discount_total', 0),
                'shipping_cost' => (float) $request->integer('shipping_cost', 0),
                'tax_rate' => (float) data_get($checkout, 'summary.tax_rate', 0),
                'tax_total' => (float) data_get($checkout, 'summary.tax_total', 0),
                'grand_total' => (float) data_get($checkout, 'summary.grand_total', 0),
                'points_earned' => (int) data_get($checkout, 'summary.points_earned', 0),
                'available_points' => (int) data_get($checkout, 'customer.available_points', 0),
            ],
        ]);
    }

    public function addToCart(AddToCartRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $shift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);

        if (! $shift) {
            return $this->error('Shift kasir belum dibuka.', 422);
        }

        $warehouseId = $shift->warehouse_id;

        $product = Product::find($validated['product_id']);

        if (! $product) {
            return $this->notFound('Produk tidak ditemukan.');
        }

        $snapshot = $this->modifierService->selectionSnapshot($product, $validated['modifier_ids'] ?? []);
        $modifierDelta = $this->modifierService->deltaFor($snapshot);
        $note = $validated['note'] ?? null;
        $lineSignature = CartLineSignature::make(array_column($snapshot, 'modifier_id'), $note);

        if ($product->is_composite) {
            $product->load('components');
            foreach ($product->components as $component) {
                $needed = (float) $component->pivot->qty * $validated['qty'];
                $avail = (int) ($component->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0);
                if ($avail < $needed) {
                    return $this->error("Stok {$component->title} tidak mencukupi.", 422);
                }
            }
            $sellPrice = (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty);
            $unitId = null;
            $conversionFactor = 1;
        } else {
            $unitId = isset($validated['unit_id']) ? (int) $validated['unit_id'] : $product->baseUnit()?->id;

            if (isset($validated['unit_id']) && ! $product->units()->whereKey($unitId)->exists()) {
                return $this->error('Satuan tidak valid untuk produk ini.', 422);
            }

            if ($product->tracksStock()) {
                $baseQty = $this->unitConversionService->toBaseUnit($product, $unitId, $validated['qty']);

                $availableStock = $warehouseId
                    ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                    : (int) $product->stock;

                if ($availableStock < $baseQty) {
                    return $this->error("Stok tidak mencukupi. Tersedia: {$availableStock}", 422);
                }
            }

            $sellPrice = $this->unitConversionService->getSellPrice($product, $unitId);
            $pu = $product->units()->where('unit_id', $unitId)->first();
            $conversionFactor = $pu?->pivot->conversion_factor ?? 1;
        }

        $unitPrice = $sellPrice + $modifierDelta;

        $cart = Cart::with(['product', 'modifiers'])
            ->where('product_id', $validated['product_id'])
            ->where('cashier_id', $request->user()->id)
            ->where('unit_id', $unitId)
            ->where('line_signature', $lineSignature)
            ->active()
            ->first();

        if ($cart) {
            $cart->increment('qty', $validated['qty']);
            $cart->price = $unitPrice * $cart->qty;
            $cart->save();
        } else {
            $cart = Cart::create([
                'cashier_id' => $request->user()->id,
                'warehouse_id' => $warehouseId,
                'product_id' => $validated['product_id'],
                'unit_id' => $unitId,
                'conversion_factor' => $conversionFactor,
                'qty' => $validated['qty'],
                'price' => $unitPrice * $validated['qty'],
                'note' => $note,
                'line_signature' => $lineSignature,
            ]);
            $cart->modifiers()->createMany($snapshot);
        }

        return $this->ok(
            new CartResource($cart->load('product', 'unit', 'modifiers')),
            'Produk ditambahkan ke keranjang'
        );
    }

    public function updateCart(UpdateCartRequest $request, Cart $cart): JsonResponse
    {
        $validated = $request->validated();

        if ($cart->cashier_id !== $request->user()->id) {
            return $this->forbidden('Bukan keranjang milik Anda.');
        }

        $shift = $this->cashierShiftService->getActiveShiftForUser($request->user()->id);

        if (! $shift) {
            return $this->error('Shift kasir belum dibuka.', 422);
        }

        $warehouseId = $shift->warehouse_id;

        $product = $cart->product;

        $cart->loadMissing('modifiers');
        $modifierDelta = (int) $cart->modifiers->sum('price_delta');

        if ($product->is_composite) {
            $product->loadMissing('components');
        }

        if ($product->is_composite || $product->tracksStock()) {
            $baseQty = $product->is_composite
                ? (int) $validated['qty']
                : $this->unitConversionService->toBaseUnit($product, $cart->unit_id, $validated['qty']);

            $availableStock = $warehouseId
                ? (int) ($product->warehouses()->where('warehouse_id', $warehouseId)->first()?->pivot->stock ?? 0)
                : (int) $product->stock;

            if ($availableStock < $baseQty) {
                return $this->error("Stok tidak mencukupi. Tersedia: {$availableStock}", 422);
            }
        }

        $baseUnitPrice = $product->is_composite
            ? (int) $product->components->sum(fn ($c) => $c->sell_price * (float) $c->pivot->qty)
            : $this->unitConversionService->getSellPrice($product, $cart->unit_id);

        $cart->qty = $validated['qty'];
        $cart->price = ($baseUnitPrice + $modifierDelta) * $validated['qty'];
        $cart->save();

        return $this->ok(new CartResource($cart->load('product', 'unit', 'modifiers')), 'Keranjang diperbarui');
    }

    public function removeFromCart(Request $request, Cart $cart): JsonResponse
    {
        if ($cart->cashier_id !== $request->user()->id) {
            return $this->forbidden('Bukan keranjang milik Anda.');
        }

        $cart->delete();

        return $this->noContent();
    }

    public function clearCart(Request $request): JsonResponse
    {
        Cart::where('cashier_id', $request->user()->id)->active()->delete();

        return $this->ok(null, 'Keranjang dikosongkan');
    }

    public function holdCart(HoldCartRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $userId = $request->user()->id;
        $activeCarts = Cart::where('cashier_id', $userId)->active()->get();

        if ($activeCarts->isEmpty()) {
            return $this->error('Keranjang kosong, tidak ada yang bisa ditahan.', 422);
        }

        $holdId = 'HOLD-'.strtoupper(Str::random(10));
        $label = $validated['label'] ?? 'Transaksi '.now()->format('H:i');

        Cart::where('cashier_id', $userId)->active()->update([
            'hold_id' => $holdId,
            'hold_label' => $label,
            'held_at' => now(),
        ]);

        return $this->ok(['hold_id' => $holdId, 'label' => $label], 'Transaksi ditahan');
    }

    public function heldCarts(Request $request): JsonResponse
    {
        $held = Cart::with('product:id,title,sell_price,image')
            ->where('cashier_id', $request->user()->id)
            ->held()
            ->get()
            ->groupBy('hold_id')
            ->map(function ($items, $holdId) {
                $first = $items->first();

                return [
                    'hold_id' => $holdId,
                    'label' => $first->hold_label,
                    'held_at' => optional($first->held_at)->toISOString(),
                    'items_count' => (int) $items->sum('qty'),
                    'total' => (float) $items->sum('price'),
                ];
            })
            ->values();

        return $this->ok(['holds' => $held]);
    }

    public function resumeHold(Request $request, string $holdId): JsonResponse
    {
        $userId = $request->user()->id;

        $activeCount = Cart::where('cashier_id', $userId)->active()->count();
        if ($activeCount > 0) {
            return $this->error('Selesaikan atau tahan transaksi aktif terlebih dahulu.', 422);
        }

        $held = Cart::where('cashier_id', $userId)->forHold($holdId)->get();
        if ($held->isEmpty()) {
            return $this->notFound('Transaksi ditahan tidak ditemukan.');
        }

        Cart::where('cashier_id', $userId)->forHold($holdId)->update([
            'hold_id' => null,
            'hold_label' => null,
            'held_at' => null,
        ]);

        return $this->ok(null, 'Transaksi dilanjutkan');
    }

    public function deleteHold(Request $request, string $holdId): JsonResponse
    {
        $deleted = Cart::where('cashier_id', $request->user()->id)->forHold($holdId)->delete();

        if ($deleted === 0) {
            return $this->notFound('Transaksi ditahan tidak ditemukan.');
        }

        return $this->noContent();
    }
}
