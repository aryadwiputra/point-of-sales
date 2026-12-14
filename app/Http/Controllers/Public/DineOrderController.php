<?php

namespace App\Http\Controllers\Public;

use App\Enums\PaymentStatus;
use App\Exceptions\PaymentGatewayException;
use App\Http\Controllers\Controller;
use App\Http\Requests\DineOrder\StoreDineOrderRequest;
use App\Models\DineOrder;
use App\Models\DineSession;
use App\Models\DiningTable;
use App\Models\Outlet;
use App\Models\PaymentSetting;
use App\Models\Product;
use App\Models\Setting;
use App\Models\Transaction;
use App\Services\ModifierService;
use App\Services\Payments\PaymentGatewayManager;
use App\Services\PricingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Inertia\Inertia;

class DineOrderController extends Controller
{
    public function __construct(
        private PricingService $pricingService,
        private ModifierService $modifierService,
        private PaymentGatewayManager $paymentGatewayManager,
    ) {}

    public function store(Request $request, string $token)
    {
        $table = DiningTable::where('token', $token)->where('is_active', true)->firstOrFail();
        $outlet = $table->area?->outlet;

        $validated = Validator::make(
            $request->all(),
            (new StoreDineOrderRequest)->rules(),
            (new StoreDineOrderRequest)->messages(),
            (new StoreDineOrderRequest)->attributes(),
        )->validate();

        $items = collect($validated['items']);
        $productIds = $items->pluck('product_id')->toArray();

        $productModels = Product::with('components')
            ->whereIn('id', $productIds)
            ->get()
            ->keyBy('id');

        $previews = $this->pricingService->previewProducts($productModels, null, null, $outlet);

        $subtotal = 0;
        $orderItems = [];

        foreach ($items as $item) {
            $product = $productModels->get($item['product_id']);
            if (! $product) {
                continue;
            }

            $unitId = $item['unit_id'] ?? null;
            $conversionFactor = $unitId
                ? ($product->units()->where('unit_id', $unitId)->first()?->pivot->conversion_factor ?? 1)
                : 1;
            $baseQty = (int) round($item['qty'] * (float) $conversionFactor);

            $snapshot = $this->modifierService->selectionSnapshot($product, $item['modifier_ids'] ?? []);
            $modifierDelta = $this->modifierService->deltaFor($snapshot);

            // Public orders are routed to the outlet's warehouse when accepted.
            $available = $this->availableStock($product, $outlet);

            // ponytail: a non-stocked menu item has no inventory gate; composites always consume their components
            if (($product->is_composite || $product->tracksStock()) && $available < $baseQty) {
                return back()->with('error', "Stok {$product->title} tidak mencukupi (tersedia: {$available}).");
            }

            $preview = $previews->get($product->id);
            $price = (int) ($preview['effective_unit_price'] ?? $product->sell_price) + $modifierDelta;
            $subtotal += $price * $item['qty'];
            $orderItems[] = [
                'product_id' => $item['product_id'],
                'unit_id' => $unitId,
                'conversion_factor' => $conversionFactor,
                'qty' => $item['qty'],
                'price' => $price,
                'note' => $item['note'] ?? null,
                'modifiers' => $snapshot,
            ];
        }

        $sessionId = DineSession::query()
            ->where('dine_table_id', $table->id)
            ->where('status', DineSession::STATUS_OPEN)
            ->value('id');

        $order = DineOrder::create([
            'dine_table_id' => $table->id,
            'dine_session_id' => $sessionId,
            'access_token' => (string) Str::uuid(),
            'status' => DineOrder::STATUS_SUBMITTED,
            'source' => DineOrder::SOURCE_QR,
            'submitted_at' => now(),
            'payment_option' => $validated['payment_option'],
            'notes' => $validated['notes'] ?? null,
            'subtotal' => $subtotal,
            'item_count' => $items->sum('qty'),
            'cashier_id' => null,
        ]);

        foreach ($orderItems as $item) {
            $modifiers = $item['modifiers'];
            unset($item['modifiers']);

            $orderItem = $order->items()->create($item);

            if ($modifiers !== []) {
                $orderItem->modifiers()->createMany($modifiers);
            }
        }

        if ($validated['payment_option'] === DineOrder::PAY_ONLINE) {
            $charge = $this->chargeOnline($order, $outlet);

            if ($charge instanceof RedirectResponse) {
                return $charge;
            }

            $order->update([
                'payment_status' => PaymentStatus::Pending->value,
                'payment_url' => $charge,
            ]);
        }

        return redirect()
            ->route('dine-order.status', $order->access_token)
            ->with('success', 'Pesanan berhasil dikirim.');
    }

    /**
     * Create a QR/Midtrans/Xendit charge for a pay_online order so the customer
     * can settle from the table. Returns the payment URL, or a redirect with an
     * error when no gateway is configured.
     *
     * @return string|RedirectResponse
     */
    private function chargeOnline(DineOrder $order, ?Outlet $outlet)
    {
        $setting = PaymentSetting::forOutlet($outlet);

        if (! $setting) {
            return redirect()->route('dine.menu', $order->table?->token ?? '')
                ->with('error', 'Gateway pembayaran belum dikonfigurasi.');
        }

        $hasOnlineGateway = $setting->isGatewayReady(PaymentSetting::GATEWAY_MIDTRANS)
            || $setting->isGatewayReady(PaymentSetting::GATEWAY_XENDIT);

        if (! $hasOnlineGateway) {
            return redirect()->route('dine.menu', $order->table?->token ?? '')
                ->with('error', 'Gateway pembayaran belum dikonfigurasi.');
        }

        $transaction = Transaction::make([
            'invoice' => 'DINE-'.$order->id,
            'grand_total' => $order->subtotal,
        ]);

        try {
            $response = $setting->isGatewayReady(PaymentSetting::GATEWAY_MIDTRANS)
                ? $this->paymentGatewayManager->createQrisPayment($transaction, $setting, $order->subtotal, 'DINE-'.$order->id)
                : $this->paymentGatewayManager->createPayment($transaction, PaymentSetting::GATEWAY_XENDIT, $setting, $order->subtotal, 'DINE-'.$order->id);

            return $response['payment_url'] ?? null;
        } catch (PaymentGatewayException $exception) {
            return redirect()->route('dine.menu', $order->table?->token ?? '')
                ->with('error', $exception->getMessage());
        }
    }

    private function availableStock(Product $product, $outlet): int
    {
        if (! $outlet) {
            return $product->compositeStock();
        }

        if (! $product->is_composite) {
            return (int) $product->warehouses()
                ->where('outlet_id', $outlet->id)
                ->where('warehouses.is_active', true)
                ->sum('product_warehouse.stock');
        }

        $stock = null;
        foreach ($product->components as $component) {
            $componentStock = (int) $component->warehouses()
                ->where('outlet_id', $outlet->id)
                ->where('warehouses.is_active', true)
                ->sum('product_warehouse.stock');
            $stock = $stock === null
                ? (int) floor($componentStock / max(1, (float) $component->pivot->qty))
                : min($stock, (int) floor($componentStock / max(1, (float) $component->pivot->qty)));
        }

        return $stock ?? 0;
    }

    public function status(string $accessToken)
    {
        $order = DineOrder::with(['table.area', 'items.product'])
            ->where('access_token', $accessToken)
            ->firstOrFail();

        $table = DiningTable::where('token', $order->table->token)
            ->where('is_active', true)
            ->firstOrFail();

        $storeName = Setting::getForOutlet('store_name', $order->table?->area?->outlet, 'Restoran');

        return Inertia::render('Public/DineOrderStatus', [
            'order' => $order,
            'table' => [
                'id' => $table->id,
                'token' => $table->token,
                'name' => $table->name,
            ],
            'storeName' => $storeName,
        ]);
    }

    public function statusCheck(string $accessToken)
    {
        $order = DineOrder::where('access_token', $accessToken)
            ->first(['id', 'status', 'payment_option', 'payment_status', 'payment_url', 'subtotal', 'item_count', 'updated_at']);

        if (! $order) {
            return response()->json(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        // ponytail: the URL token is the only auth factor — poll access is bounded by a 24h window and a rate limit on the route
        if ($order->updated_at->lt(now()->subHours(24))) {
            return response()->json(['message' => 'Pesanan sudah kedaluwarsa.'], 410);
        }

        return response()->json(['order' => $order]);
    }
}
