<?php

use App\Enums\TransactionSource;
use App\Models\DineBill;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('source', 16)->default(TransactionSource::Pos->value)->after('order_type');
        });

        // Backfill: transactions that came from a dine bill were dine-in orders.
        $billTransactionIds = DineBill::query()
            ->whereNotNull('transaction_id')
            ->pluck('transaction_id');

        if ($billTransactionIds->isNotEmpty()) {
            DB::table('transactions')
                ->whereIn('id', $billTransactionIds)
                ->update(['source' => TransactionSource::DineIn->value]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn('source');
        });
    }
};
