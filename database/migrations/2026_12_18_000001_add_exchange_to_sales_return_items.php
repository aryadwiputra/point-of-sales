<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales_return_items', function (Blueprint $table) {
            $table->foreignId('exchange_product_id')->nullable()->after('product_id')->constrained('products')->nullOnDelete();
            $table->integer('exchange_qty')->nullable()->after('exchange_product_id');
            $table->bigInteger('exchange_unit_price')->nullable()->after('exchange_qty');
        });
    }

    public function down(): void
    {
        Schema::table('sales_return_items', function (Blueprint $table) {
            $table->dropForeign(['exchange_product_id']);
            $table->dropColumn(['exchange_product_id', 'exchange_qty', 'exchange_unit_price']);
        });
    }
};
