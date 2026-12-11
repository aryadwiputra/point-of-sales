<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('appearance_theme', 16)->default('classic');
            $table->string('appearance_mode', 16)->default('system');
            $table->string('appearance_color', 16)->default('indigo');
            $table->string('appearance_font', 16)->default('inter');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'appearance_theme',
                'appearance_mode',
                'appearance_color',
                'appearance_font',
            ]);
        });
    }
};
