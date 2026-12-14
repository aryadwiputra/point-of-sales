<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Setting::set(
            'receivable_payment_approval_threshold',
            '0',
            'Nominal pembayaran piutang maksimal yang masuk langsung tanpa approval. 0 = nonaktif.'
        );

        Schema::table('receivable_payments', function (Blueprint $table) {
            $table->string('approval_status', 20)->default('approved'); // approved, pending, denied
            $table->foreignId('approved_by')->nullable()->after('approval_status')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('approval_note')->nullable();
            $table->index('approval_status');
        });
    }

    public function down(): void
    {
        Schema::table('receivable_payments', function (Blueprint $table) {
            $table->dropIndex(['approval_status']);
            $table->dropForeign(['approved_by']);
            $table->dropColumn(['approval_status', 'approved_by', 'approved_at', 'approval_note']);
        });

        Setting::where('key', 'receivable_payment_approval_threshold')->delete();
    }
};
