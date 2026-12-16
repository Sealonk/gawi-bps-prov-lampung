<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('keuangan_notifikasis')) {
            Schema::table('keuangan_notifikasis', function (Blueprint $table) {
                $table->string('no_hp', 30)->nullable()->change();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('keuangan_notifikasis')) {
            Schema::table('keuangan_notifikasis', function (Blueprint $table) {
                $table->string('no_hp', 30)->nullable(false)->change();
            });
        }
    }
};
