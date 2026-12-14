<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('modifiers', function (Blueprint $table) {
            $table->integer('cost')->default(0)->after('price_delta');
        });

        foreach (['cart_modifiers', 'transaction_detail_modifiers', 'dine_order_item_modifiers'] as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->integer('cost')->default(0)->after('price_delta');
            });
        }
    }

    public function down(): void
    {
        Schema::table('modifiers', function (Blueprint $table) {
            $table->dropColumn('cost');
        });

        foreach (['cart_modifiers', 'transaction_detail_modifiers', 'dine_order_item_modifiers'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropColumn('cost');
            });
        }
    }
};
