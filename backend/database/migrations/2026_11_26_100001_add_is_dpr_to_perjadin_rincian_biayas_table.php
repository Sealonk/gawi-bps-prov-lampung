<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan kolom is_dpr pada perjadin_rincian_biayas untuk menentukan
     * apakah item biaya (khususnya Transport & E-Toll) dimasukkan ke Daftar Pengeluaran Riil (DPR).
     */
    public function up(): void
    {
        if (! Schema::hasColumn('perjadin_rincian_biayas', 'is_dpr')) {
            Schema::table('perjadin_rincian_biayas', function (Blueprint $table) {
                $table->boolean('is_dpr')->default(false)->after('status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('perjadin_rincian_biayas', 'is_dpr')) {
            Schema::table('perjadin_rincian_biayas', function (Blueprint $table) {
                $table->dropColumn('is_dpr');
            });
        }
    }
};
