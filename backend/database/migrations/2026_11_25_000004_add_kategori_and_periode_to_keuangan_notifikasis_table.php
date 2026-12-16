<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('keuangan_notifikasis', function (Blueprint $table) {
            if (! Schema::hasColumn('keuangan_notifikasis', 'kategori_id')) {
                $table->unsignedBigInteger('kategori_id')->nullable()->index();
            }
            if (! Schema::hasColumn('keuangan_notifikasis', 'blast_id')) {
                $table->unsignedBigInteger('blast_id')->nullable()->index();
            }
            if (! Schema::hasColumn('keuangan_notifikasis', 'periode')) {
                $table->char('periode', 7)->nullable()->index(); // YYYY-MM
            }
            if (! Schema::hasColumn('keuangan_notifikasis', 'jenis')) {
                $table->enum('jenis', ['manual', 'import', 'rekap'])->default('manual')->index();
            }
        });

        if (Schema::hasColumn('keuangan_notifikasis', 'kategori_id')) {
            Schema::table('keuangan_notifikasis', function (Blueprint $table) {
                $table->foreign('kategori_id')
                    ->references('id')
                    ->on('keuangan_kategoris')
                    ->nullOnDelete();

                $table->foreign('blast_id')
                    ->references('id')
                    ->on('keuangan_blasts')
                    ->nullOnDelete();
            });
        }

        // Backfill periode dari tanggal_transfer untuk data lama
        if (Schema::hasColumn('keuangan_notifikasis', 'periode')) {
            DB::table('keuangan_notifikasis')
                ->whereNull('periode')
                ->whereNotNull('tanggal_transfer')
                ->update(['periode' => DB::raw("DATE_FORMAT(tanggal_transfer, '%Y-%m')")]);
        }
    }

    public function down(): void
    {
        Schema::table('keuangan_notifikasis', function (Blueprint $table) {
            $table->dropForeign(['kategori_id']);
            $table->dropForeign(['blast_id']);
            $table->dropColumn(['kategori_id', 'blast_id', 'periode', 'jenis']);
        });
    }
};
