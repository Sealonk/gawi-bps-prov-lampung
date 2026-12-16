<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('mitras', function (Blueprint $table) {
            if (! Schema::hasColumn('mitras', 'kategori_mitra')) {
                $table->string('kategori_mitra', 20)->default('kepka')->after('jabatan')->comment('kepka atau non_kepka');
            }
            if (! Schema::hasColumn('mitras', 'tahun')) {
                $table->unsignedSmallInteger('tahun')->default((int) date('Y'))->after('kategori_mitra')->comment('Tahun aktif mitra');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('mitras', function (Blueprint $table) {
            if (Schema::hasColumn('mitras', 'tahun')) {
                $table->dropColumn('tahun');
            }
            if (Schema::hasColumn('mitras', 'kategori_mitra')) {
                $table->dropColumn('kategori_mitra');
            }
        });
    }
};
