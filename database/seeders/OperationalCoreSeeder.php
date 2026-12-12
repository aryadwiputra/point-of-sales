<?php

namespace Database\Seeders;

use App\Models\CashierShift;
use App\Models\CustomerCredit;
use App\Models\Profit;
use App\Models\SalesReturn;
use App\Models\Transaction;
use App\Models\TransactionDetail;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\CashierShiftService;
use App\Services\StockMutationService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class OperationalCoreSeeder extends Seeder
{
    public function run(): void
    {
        if (
            ! Schema::hasTable('cashier_shifts')
            || ! Schema::hasTable('sales_returns')
            || ! Schema::hasTable('sales_return_items')
        ) {
            $this->command?->warn('Skipping OperationalCoreSeeder because required tables do not exist.');

            return;
        }

        $cashier = User::where('email', 'cashier@gmail.com')->first();
        $barista = User::where('email', 'barista@gmail.com')->first();
        $barista2 = User::where('email', 'barista2@gmail.com')->first();
        $supervisor = User::where('email', 'arya@gmail.com')->first() ?? $cashier;

        $warehouses = Warehouse::whereIn('code', ['WH-TJH', 'WH-CBN', 'WH-BGT'])->get()->keyBy('code');

        if (! $cashier || ! $barista || ! $barista2 || ! $supervisor || $warehouses->count() < 3) {
            $this->command?->warn('Skipping OperationalCoreSeeder because demo outlets or users are missing.');

            return;
        }

        $transactions = Transaction::with(['details.product', 'customer'])
            ->orderBy('id')
            ->get();

        if ($transactions->count() < 3) {
            $this->command?->warn('Skipping OperationalCoreSeeder because sample transactions are not available.');

            return;
        }

        $this->command?->info('Seeding cashier shifts and sales returns per outlet...');

        DB::transaction(function () use ($cashier, $barista, $barista2, $supervisor, $warehouses, $transactions) {
            SalesReturn::query()->delete();
            CustomerCredit::query()->delete();
            CashierShift::query()->delete();

            Transaction::query()->update(['cashier_shift_id' => null]);

            $today = now();
            $twoDaysAgo = $today->copy()->subDays(2)->setTime(8, 0);
            $yesterday = $today->copy()->subDay()->setTime(9, 0);
            $todayOpen = $today->copy()->setTime(8, 0);

            $plan = [
                'WH-TJH' => ['user' => $cashier, 'history' => true, 'opening' => [175000, 200000, 250000]],
                'WH-CBN' => ['user' => $barista, 'history' => true, 'opening' => [150000, 175000, 200000]],
                'WH-BGT' => ['user' => $barista2, 'history' => false, 'opening' => [125000, 150000]],
            ];

            $shifts = [];
            $historyShifts = [];
            $recentShifts = [];

            foreach ($plan as $code => $config) {
                $warehouse = $warehouses->get($code);
                $user = $config['user'];
                $openings = $config['opening'];

                if ($config['history']) {
                    $historyShifts[$code] = CashierShift::create([
                        'user_id' => $user->id,
                        'opened_by' => $supervisor->id,
                        'opened_at' => $twoDaysAgo,
                        'warehouse_id' => $warehouse->id,
                        'opening_cash' => $opening = $openings[0],
                        'expected_cash' => $opening,
                        'notes' => "Shift dua hari lalu di {$warehouse->name}.",
                        'status' => CashierShift::STATUS_OPEN,
                    ]);

                    $shifts[$code]['history'] = $historyShifts[$code];
                    array_shift($openings);
                }

                $recentShifts[$code] = CashierShift::create([
                    'user_id' => $user->id,
                    'opened_by' => $user->id,
                    'opened_at' => $yesterday,
                    'warehouse_id' => $warehouse->id,
                    'opening_cash' => $opening = $openings[0],
                    'expected_cash' => $opening,
                    'notes' => "Shift kemarin di {$warehouse->name}.",
                    'status' => CashierShift::STATUS_OPEN,
                ]);

                $shifts[$code]['recent'] = $recentShifts[$code];
                $openings = array_slice($openings, 1);

                $shifts[$code]['active'] = CashierShift::create([
                    'user_id' => $user->id,
                    'opened_by' => $user->id,
                    'opened_at' => $todayOpen,
                    'warehouse_id' => $warehouse->id,
                    'opening_cash' => $opening = $openings[0],
                    'expected_cash' => $opening,
                    'notes' => "Shift aktif hari ini di {$warehouse->name}.",
                    'status' => CashierShift::STATUS_OPEN,
                ]);
            }

            $codeByWarehouse = $warehouses->mapWithKeys(fn (Warehouse $warehouse, string $code) => [$warehouse->id => $code]);

            foreach ($transactions as $transaction) {
                $code = $codeByWarehouse->get($transaction->warehouse_id);

                if (! $code || ! isset($shifts[$code])) {
                    continue;
                }

                $date = $transaction->created_at->toDateString();
                $shift = collect($shifts[$code])->first(
                    fn (CashierShift $candidate) => $candidate->opened_at->toDateString() === $date,
                );

                $transaction->update(['cashier_shift_id' => $shift?->id]);
            }

            $this->seedSalesReturns(
                transactions: $transactions,
                cashier: $cashier,
                shifts: $shifts,
                codeByWarehouse: $codeByWarehouse,
            );

            $offsets = [-5000, 2500];

            foreach (array_values($historyShifts) as $index => $shift) {
                $this->closeShiftWithOffset(
                    $shift,
                    $supervisor,
                    $shift->opened_at->copy()->setTime(16, 30),
                    $offsets[$index % count($offsets)],
                    'Closing dua hari lalu dengan selisih kecil.',
                );
            }

            foreach ($recentShifts as $code => $shift) {
                $forceClose = $code === 'WH-TJH';

                $this->closeShiftWithOffset(
                    $shift,
                    $forceClose ? $supervisor : $shift->user_id,
                    $shift->opened_at->copy()->setTime(17, 15),
                    $forceClose ? 7000 : -2000,
                    $forceClose
                        ? 'Supervisor menutup shift terlambat dengan selisih lebih.'
                        : 'Closing normal dengan selisih kurang kecil.',
                    $forceClose,
                );
            }
        });
    }

    /**
     * @param  array<string, array<string, CashierShift>>  $shifts
     */
    private function seedSalesReturns(
        Collection $transactions,
        User $cashier,
        array $shifts,
        Collection $codeByWarehouse,
    ): void {
        $stockMutationService = app(StockMutationService::class);

        $shiftFor = function (Transaction $transaction) use ($shifts, $codeByWarehouse): ?CashierShift {
            $code = $codeByWarehouse->get($transaction->warehouse_id);

            return $shifts[$code]['active'] ?? null;
        };

        $creditTransaction = $transactions->first(
            fn (Transaction $transaction) => $transaction->customer_id !== null
                && $transaction->payment_status === 'paid'
                && $transaction->payment_method !== 'cash',
        );

        if ($creditTransaction && ($shift = $shiftFor($creditTransaction))) {
            $detail = $creditTransaction->details->first();

            if ($detail && $detail->product) {
                $this->createCompletedSalesReturn(
                    transaction: $creditTransaction,
                    detail: $detail,
                    cashier: $cashier,
                    shift: $shift,
                    type: 'store_credit',
                    returnReason: 'Pelanggan menerima credit note untuk item yang tidak sesuai.',
                    notes: 'Retur sample untuk module 3 dengan store credit.',
                    stockMutationService: $stockMutationService,
                );
            }
        }

        $cashTransaction = $transactions->first(
            fn (Transaction $transaction) => $transaction->customer_id !== null
                && $transaction->payment_status === 'paid'
                && $transaction->payment_method === 'cash',
        );

        if ($cashTransaction && ($shift = $shiftFor($cashTransaction))) {
            $detail = $cashTransaction->details->first();

            if ($detail && $detail->product) {
                $this->createCompletedSalesReturn(
                    transaction: $cashTransaction,
                    detail: $detail,
                    cashier: $cashier,
                    shift: $shift,
                    type: 'refund_cash',
                    returnReason: 'Pesanan salah input dan dana dikembalikan tunai.',
                    notes: 'Retur sample untuk cash refund.',
                    stockMutationService: $stockMutationService,
                );
            }
        }

        $draftTransaction = $transactions->first(
            fn (Transaction $transaction) => $transaction->customer_id !== null
                && $transaction->details->count() > 1,
        );

        if ($draftTransaction && ($shift = $shiftFor($draftTransaction))) {
            $detail = $draftTransaction->details->last();

            if ($detail && $detail->product) {
                $unitPrice = (int) round($detail->price / max(1, $detail->qty));

                $draftReturn = SalesReturn::create([
                    'code' => $this->generateSalesReturnCode(),
                    'transaction_id' => $draftTransaction->id,
                    'customer_id' => $draftTransaction->customer_id,
                    'cashier_id' => $cashier->id,
                    'cashier_shift_id' => $shift->id,
                    'status' => 'draft',
                    'return_type' => 'refund_cash',
                    'refund_amount' => $unitPrice,
                    'credited_amount' => 0,
                    'total_return_amount' => $unitPrice,
                    'notes' => 'Draft retur sample yang belum difinalisasi.',
                ]);

                $draftReturn->items()->create([
                    'transaction_detail_id' => $detail->id,
                    'product_id' => $detail->product_id,
                    'qty_sold' => (int) $detail->qty,
                    'qty_returned_before' => 0,
                    'qty_return' => 1,
                    'unit_price' => $unitPrice,
                    'subtotal' => $unitPrice,
                    'return_reason' => 'Menunggu konfirmasi retur dari admin.',
                    'restock_to_inventory' => true,
                ]);
            }
        }
    }

    private function createCompletedSalesReturn(
        Transaction $transaction,
        TransactionDetail $detail,
        User $cashier,
        CashierShift $shift,
        string $type,
        string $returnReason,
        string $notes,
        StockMutationService $stockMutationService
    ): void {
        $product = $detail->product;
        if (! $product) {
            return;
        }

        $qtyReturn = min(1, (int) $detail->qty);
        $unitPrice = (int) round($detail->price / max(1, $detail->qty));
        $subtotal = $unitPrice * $qtyReturn;
        $completedAt = $shift->opened_at->copy()->addHours(3);

        $salesReturn = SalesReturn::create([
            'code' => $this->generateSalesReturnCode(),
            'transaction_id' => $transaction->id,
            'customer_id' => $transaction->customer_id,
            'cashier_id' => $cashier->id,
            'cashier_shift_id' => $shift->id,
            'status' => 'completed',
            'return_type' => $type,
            'refund_amount' => $type === 'refund_cash' ? $subtotal : 0,
            'credited_amount' => $type === 'store_credit' ? $subtotal : 0,
            'total_return_amount' => $subtotal,
            'notes' => $notes,
            'completed_at' => $completedAt,
            'created_at' => $completedAt,
            'updated_at' => $completedAt,
        ]);

        $salesReturn->items()->create([
            'transaction_detail_id' => $detail->id,
            'product_id' => $detail->product_id,
            'qty_sold' => (int) $detail->qty,
            'qty_returned_before' => 0,
            'qty_return' => $qtyReturn,
            'unit_price' => $unitPrice,
            'subtotal' => $subtotal,
            'return_reason' => $returnReason,
            'restock_to_inventory' => true,
            'created_at' => $completedAt,
            'updated_at' => $completedAt,
        ]);

        $stockBefore = (int) $product->stock;
        $stockAfter = $stockBefore + $qtyReturn;
        $product->update(['stock' => $stockAfter]);

        $stockMutationService->recordSalesReturnRestock(
            product: $product,
            salesReturn: $salesReturn,
            stockBefore: $stockBefore,
            stockAfter: $stockAfter,
            reason: $returnReason,
            userId: $cashier->id,
        );

        $margin = ($unitPrice - (int) $product->buy_price) * $qtyReturn;
        Profit::create([
            'transaction_id' => $transaction->id,
            'total' => -$margin,
            'created_at' => $completedAt,
            'updated_at' => $completedAt,
        ]);

        if ($type === 'store_credit' && $transaction->customer_id) {
            CustomerCredit::create([
                'customer_id' => $transaction->customer_id,
                'sales_return_id' => $salesReturn->id,
                'amount' => $subtotal,
                'balance' => $subtotal,
                'notes' => 'Saldo toko sample dari retur '.$salesReturn->code,
                'created_at' => $completedAt,
                'updated_at' => $completedAt,
            ]);
        }
    }

    private function closeShiftWithOffset(
        CashierShift $shift,
        int|User $actor,
        $closedAt,
        int $differenceOffset,
        string $closeNotes,
        bool $forceClose = false,
    ): void {
        $cashierShiftService = app(CashierShiftService::class);
        $summary = $cashierShiftService->calculateSummary($shift);
        $actualCash = max(0, $summary['expected_cash'] + $differenceOffset);

        $cashierShiftService->closeShift(
            shift: $shift,
            actor: $actor instanceof User ? $actor : User::find($actor),
            actualCash: $actualCash,
            closeNotes: $closeNotes,
            forceClose: $forceClose,
        );

        $shift->refresh();
        $shift->timestamps = false;
        $shift->update([
            'opened_at' => $shift->opened_at,
            'closed_at' => $closedAt,
            'created_at' => $shift->opened_at,
            'updated_at' => $closedAt,
        ]);
    }

    private function generateSalesReturnCode(): string
    {
        do {
            $code = 'SR-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));
        } while (SalesReturn::where('code', $code)->exists());

        return $code;
    }
}
